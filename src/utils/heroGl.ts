// biome-ignore-all lint/style/noNonNullAssertion: uniform 数组与暂存区的下标都由固定布局和循环边界给出
// 首页 Hero 画布的 WebGL 渲染器：地形、等高线、轨迹、粒子全部画在 GPU 上，主线程每帧只填一小块
// uniform、发几次绘制。Canvas 2D 每帧都要在 CPU 上重建几千条线段的路径，再由 GPU 进程细分，开销
// 随刷新率线性涨；这里每帧的工作量与线段数无关，所以不必限帧。
//
// 都不带顶点属性——顶点着色器按 gl_VertexID / gl_InstanceID 自己算出该处理哪个点。
//
// 每帧：
//   · 轨迹：三角形带 + 斜接接头画折线（点存在一张纹理里，只在追加轨迹点时上传），实例化的小四边形
//     画起点环、迭代点、粒子、光晕、涟漪；
//   · 地形：把缓存纹理垫到轨迹之下（"画在已有内容下面"的混合模式，与原先两层画布的叠加顺序一致）。
//
// 地形缓存（纸面方格、等高线）不每帧重算——地形每秒只挪几个像素，整幅逐像素重算是这块画布在 GPU 上
// 最贵的一遍，而切换渲染目标本身也有固定开销。到点（调用方按动画倍速给出间隔）、换色、改尺寸、上下文
// 恢复时才重画，每帧只是把它垫到轨迹之下。指针势阱与聚光跟着指针走，不进缓存：合成的那一遍只在指针
// 周围（势阱支撑半径与聚光半径里较大的那个）逐像素现算，其余像素直接取缓存。重画分两遍：
//   场：把 12 个地形核的场值与梯度算进一张低分辨率半浮点纹理。核的支撑半径不小于 40px，
//      2px 一个采样再双线性插值，比原先 5px 网格上的 marching squares 还准；
//   地形：逐像素查场纹理，算等高线与纸面方格，写进缓存纹理。
//
// 拿不到 WebGL2 或渲染不了半浮点纹理时 create 返回 null，调用方退回 Canvas 2D。样式数字由调用方
// 通过 GlConfig 传进来（烘焙进着色器），和 Canvas 2D 版用的是同一组常量。
// 离开首页时 dispose()：先删掉显存里的对象，画布从文档里摘掉之后再丢掉上下文——站内跳转如果没换成，
// Astro 会在同一份 DOM 上重新触发初始化，那张画布的上下文类型已经定下，得还能接着用。

export interface GlBlob {
	cx: number;
	cy: number;
	ampNow: number;
	invR2: number;
}

export interface GlRacer {
	tx: Float32Array;
	ty: Float32Array;
	head: number;
	n: number;
	state: { x: number; y: number };
}

export interface GlRipple {
	x: number;
	y: number;
	/** 0 → 1 的播放进度 */
	k: number;
}

export interface GlFrame {
	width: number; // CSS px
	height: number;
	dpr: number;
	unit: number;
	pointerX: number;
	pointerY: number;
	presence: number;
	/** 本轮的淡入 / 淡出 */
	env: number;
	/** 当前时刻（ms）与地形缓存的整幅重画间隔（ms）；地形只按这个节奏更新 */
	now: number;
	terrainEvery: number;
	/** 颜色、尺寸刚变过，或停过一阵画布内容不保证还在：这一帧整幅重画地形 */
	terrainDirty: boolean;
	/** CSS 颜色串；变了才会重新解析 */
	ink: string;
	accent: string;
	/** 前 12 个是地形核，最后一个是当前帧的指针势阱 */
	blobs: readonly GlBlob[];
	starts: readonly { x: number; y: number }[];
	racers: readonly GlRacer[];
	activeCount: number;
	selected: number;
	ripples: readonly GlRipple[];
}

export interface GlConfig {
	optCount: number; // 每组的方案数（粒子下标 = 起点序号 × optCount + 方案序号）
	trailMax: number; // 每条轨迹保留的点数
	dotEvery: number; // 每几个轨迹点画一个迭代点
	maxStarts: number;
	maxRipples: number;
	levelMin: number;
	levelStep: number;
	/** 每条等高线的线宽（CSS px）与透明度 */
	levels: readonly { width: number; alpha: number }[];
	paperStep: number;
	paperAlpha: number;
	spotRadius: number; // × unit
	ghostWidth: number;
	ghostAlpha: number;
	ghostHeadRadius: number;
	ghostHeadAlpha: number;
	selectedWidth: number;
	selectedAlpha: number;
	dotRadius: number;
	/** 迭代点透明度的常数项与随新旧变化的系数 */
	dotAlpha: readonly [number, number];
	coreRadius: number;
	haloRadius: number;
	haloAlpha: number;
	startRadius: number;
	startWidth: number;
	startAlpha: number;
	rippleFrom: number;
	rippleSpan: number;
	rippleWidth: number;
	rippleAlpha: number;
}

export interface GlRenderer {
	render(frame: GlFrame): void;
	dispose(): void;
}

const BLOBS = 12; // 地形核（不含指针势阱）
const BUCKETS = 4; // 选中轨迹按新旧分的透明度档数
const FIELD_STEP = 2; // 场纹理每格覆盖的 CSS px

/** std140 布局：数组的每个元素都占一个 vec4（4 个 float），vec2 数组也一样。顺序须与着色器里的声明一致 */
const layout = (cfg: GlConfig) => {
	const racers = cfg.maxStarts * cfg.optCount;
	const block = (ofs: number, n: number) => ({ ofs, n });
	const view = block(0, 4);
	const pointer = block(view.ofs + view.n, 4);
	const counts = block(pointer.ofs + pointer.n, 4);
	const ink = block(counts.ofs + counts.n, 4);
	const accent = block(ink.ofs + ink.n, 4);
	const well = block(accent.ofs + accent.n, 4);
	const heads = block(well.ofs + well.n, racers * 4);
	const starts = block(heads.ofs + heads.n, cfg.maxStarts * 4);
	const ripples = block(starts.ofs + starts.n, cfg.maxRipples * 4);
	const blobs = block(ripples.ofs + ripples.n, BLOBS * 4);
	const levelStyle = block(blobs.ofs + blobs.n, cfg.levels.length * 4);
	return {
		view,
		pointer,
		counts,
		ink,
		accent,
		well,
		heads,
		starts,
		ripples,
		blobs,
		levelStyle,
		total: levelStyle.ofs + levelStyle.n,
	};
};
type Layout = ReturnType<typeof layout>;

const float = (x: number) => x.toFixed(4);

const sources = (cfg: GlConfig) => {
	const racers = cfg.maxStarts * cfg.optCount;
	const levels = cfg.levels.length;
	const level = `${float(cfg.levelMin)} + float(k) * ${float(cfg.levelStep)}`;
	// 各个着色器共用的一块 uniform：每帧由主线程整块写入。GLSL ES 3.00 不支持在声明里写 binding，
	// 用的是 uniform 块的默认槽位 0（JS 里把缓冲绑到 0 号槽即可）
	const common = `layout(std140) uniform Frame {
	vec4 uView; // width, height, dpr, unit（CSS px）
	vec4 uPointer; // x, y, presence, env
	vec4 uCounts; // n, active, selected, startCount
	vec4 uInk;
	vec4 uAccent;
	vec4 uWell; // cx, cy, ampNow, invR2
	vec4 uHeads[${racers}];
	vec4 uStarts[${cfg.maxStarts}];
	vec4 uRipples[${cfg.maxRipples}];
	vec4 uBlobs[${BLOBS}];
	vec2 uLevelStyle[${levels}]; // width, alpha
};`;
	const header = `#version 300 es
precision highp float;
`;
	// gl_FragCoord 的原点在左下角（y 向上），画布坐标是左上角原点。凡是拿片元位置和画布坐标比的地方
	// （指针位置、精灵中心）都得先折回"距顶边的像素数"。依赖 uniform 块，须接在 common 之后
	const fragPx = `vec2 fragPx() {
	return vec2(gl_FragCoord.x, uView.y * uView.z - gl_FragCoord.y);
}
`;
	const toClip =
		"gl_Position = vec4(pos.x / (uView.x * uView.z) * 2.0 - 1.0, 1.0 - pos.y / (uView.y * uView.z) * 2.0, 0.0, 1.0);";
	const fullscreen = `${header}
void main() {
	vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
	gl_Position = vec4(corner, 0.0, 1.0);
}`;
	// 场纹理这一遍不折 y：渲染进纹理的片元按 gl_FragCoord 行号落到纹理的同一行，地形那一遍按同一个行序
	// 取回来，两边抵消，场值自然是对得上的
	const field = `${header}
${common}
uniform vec2 uFieldSize; // 场纹理的像素数
out vec4 outColor;
void main() {
	vec2 p = gl_FragCoord.xy / uFieldSize * uView.xy; // 这个采样点的 CSS 坐标（y 向下数）
	float f = 0.0;
	vec2 g = vec2(0.0);
	for (int i = 0; i < ${BLOBS}; i++) {
		vec4 b = uBlobs[i];
		vec2 d = p - b.xy;
		float q = 1.0 - dot(d, d) * b.w;
		if (q > 0.0) {
			float q2 = q * q;
			f += b.z * q2 * q;
			g -= d * (b.z * q2 * 6.0 * b.w);
		}
	}
	outColor = vec4(f, g, 1.0); // alpha 没用，占位
}`;
	// 第 k 个轨迹点属于四档新旧里的哪一档（档界与 Canvas 2D 版逐点一致：k 小于第 b+1 档的起点）
	const bucketFn = `int bucket(int k, int n) {
	float quarter = float(n - 1) * 0.25;
	int b = 3;
	if (k < int(floor(quarter * 3.0))) b = 2;
	if (k < int(floor(quarter * 2.0))) b = 1;
	if (k < int(floor(quarter))) b = 0;
	return b;
}
// 迭代点归哪一档画：Canvas 2D 每一档从"上一个 4 的倍数"画到本档终点，所以是第一个终点不小于 k 的档。
// n < 2 时前三档整档不画
int dotBucket(int k, int n) {
	if (n < 2) return ${BUCKETS - 1};
	float quarter = float(n - 1) * 0.25;
	int b = 3;
	if (k <= int(floor(quarter * 3.0))) b = 2;
	if (k <= int(floor(quarter * 2.0))) b = 1;
	if (k <= int(floor(quarter))) b = 0;
	return b;
}`;
	// 到第 k 条等高线的距离（CSS px）= 场值差 ÷ 坡度，再折成线宽的抗锯齿覆盖度：
	// 线宽与距离都换到设备像素，覆盖度 = 线的半宽 + 半个像素 − 距离（与 Canvas 2D 描边一致）
	const levelDist = `float dist = abs(f - (${level})) / slope * uView.z;
		float cov = clamp(uLevelStyle[k].x * uView.z * 0.5 - dist + 0.5, 0.0, 1.0);`;
	// 指针势阱：跟着指针走，逐像素现算
	const wellLines = [
		"// 指针势阱：跟着指针走，逐像素现算",
		"vec4 w = uWell;",
		"vec2 d = p - w.xy;",
		"float q = 1.0 - dot(d, d) * w.w;",
		"if (q > 0.0) {",
		"	float q2 = q * q;",
		"	f += w.z * q2 * q;",
		"	grad -= d * (w.z * q2 * 6.0 * w.w);",
		"}",
	];
	// 指针聚光：指针周围的等高线用 accent 径向渐变重描一遍，透明度只随到指针的距离变
	const spotLines = [
		"// 指针聚光：指针周围的等高线用 accent 径向渐变重描一遍",
		"float spot = 0.0;",
		"if (uPointer.z > 0.01) {",
		`	float R = ${float(cfg.spotRadius)} * uView.w;`,
		"	float dd = length(p - uPointer.xy);",
		"	if (dd < R) {",
		"		float t = dd / R;",
		"		spot = uPointer.z * (t < 0.35 ? mix(0.55, 0.26, t / 0.35) : mix(0.26, 0.0, (t - 0.35) / 0.65));",
		"	}",
		"}",
	];
	const spotApplyLines = [
		"	// 并进同一个循环：不同的等高线不会相交，逐条先墨色后 accent，与分两遍画的结果一样",
		"	if (spot > 0.0) {",
		"		float sa = cov * spot;",
		"		acc = over(acc, sa, uAccent.rgb);",
		"		accA += sa * (1.0 - accA);",
		"	}",
	];
	/** 把若干行 GLSL 缩进一级再接起来；空行保持为空行 */
	const indent = (lines: string[]) => lines.map((l) => (l.trim() ? `\t${l}` : l)).join("\n");
	// 地形颜色（预乘）：纸面方格 → 等高线。withPointer 时还算指针势阱与聚光——写缓存的那一遍不带指针
	// （地形本身与指针无关），每帧合成的那一遍只在指针周围算
	const shadeTerrain = (withPointer: boolean) =>
		[
			"vec4 shadeTerrain(vec2 p) {",
			"	// textureLod 而不是 texture：这里永远是放大采样、只取 0 级，结果一样，但不带导数计算。",
			"	// 每帧都跑的合成那一遍里，只要着色器里出现带导数的取样，整遍都会明显变慢（实测悬停帧 0.33ms → 0.09ms）",
			"	vec4 base = textureLod(uField, p / uView.xy, 0.0);",
			"	float f = base.x;",
			"	vec2 grad = base.yz;",
			withPointer ? indent(wellLines) : "",
			"	float slope = length(grad);",
			`	int kc = int(floor((f - ${float(cfg.levelMin)}) / ${float(cfg.levelStep)}));`,
			"",
			"	// 1) 纸面方格：以画布中心对齐，静止不动",
			`	float paper = ${float(cfg.paperStep)};`,
			"	float gx = mod(floor(uView.x * 0.5 + 0.5), paper) + 0.5;",
			"	float gy = mod(floor(uView.y * 0.5 + 0.5), paper) + 0.5;",
			"	float dx = abs(p.x - (gx + floor((p.x - gx) / paper + 0.5) * paper)) * uView.z;",
			"	float dy = abs(p.y - (gy + floor((p.y - gy) / paper + 0.5) * paper)) * uView.z;",
			`	float pa = ${float(cfg.paperAlpha)} * max(clamp(0.5 * uView.z - dx + 0.5, 0.0, 1.0), clamp(0.5 * uView.z - dy + 0.5, 0.0, 1.0));`,
			"	vec3 acc = uInk.rgb * pa;",
			"	float accA = pa;",
			"",
			"	// 2) 等高线：相邻两条离得比线宽远得多，只需看围住当前场值的几条",
			withPointer ? indent(spotLines) : "",
			"	for (int j = -1; j <= 2; j++) {",
			"		int k = kc + j;",
			`		if (k < 0 || k >= ${levels} || slope < 1e-6) continue;`,
			`		${levelDist}`,
			"		float a = cov * uLevelStyle[k].y;",
			"		acc = over(acc, a, uInk.rgb);",
			"		accA += a * (1.0 - accA);",
			withPointer ? spotApplyLines.join("\n") : "",
			"	}",
			"	return vec4(acc, accA);",
			"}",
		].join("\n");
	const overFn = `// 在累计色 acc（预乘）上以透明度 a 盖一层 rgb
vec3 over(vec3 acc, float a, vec3 rgb) {
	return rgb * a + acc * (1.0 - a);
}
`;
	// 重画地形缓存（预乘色 + alpha）。不每帧跑：到点、换色、改尺寸、刚恢复时才跑
	const terrain = `${header}
${common}
${fragPx}
uniform sampler2D uField;
out vec4 outColor;
${overFn}${shadeTerrain(false)}
void main() {
	outColor = shadeTerrain(fragPx() / uView.z);
}`;
	// 每帧跑：把地形缓存垫到轨迹之下。指针在舞台里时，指针周围那一块（势阱的支撑半径与聚光半径
	// 里较大的那个，多留两像素）改为现算——这样指针动的时候不必重画缓存、不必切换渲染目标
	const composite = `${header}
${common}
${fragPx}
uniform sampler2D uField;
uniform sampler2D uTerrain;
out vec4 outColor;
${overFn}${shadeTerrain(true)}
void main() {
	vec2 p = fragPx() / uView.z;
	vec2 toPointer = p - uPointer.xy;
	float reach = uWell.w > 0.0 ? inversesqrt(uWell.w) : 0.0;
	float limit = max(${float(cfg.spotRadius)} * uView.w, reach) + 2.0;
	if (uPointer.z <= 0.01 || dot(toPointer, toPointer) >= limit * limit) {
		outColor = texelFetch(uTerrain, ivec2(gl_FragCoord.xy), 0);
		return;
	}
	outColor = shadeTerrain(p);
}`;
	const linesVert = `${header}
${common}
uniform sampler2D uTrail;
out float vAcross;
flat out vec4 vColor;
${bucketFn}
void main() {
	int n = int(uCounts.x + 0.5);
	int nActive = int(uCounts.y + 0.5);
	int sel = int(uCounts.z + 0.5);
	// 实例先排对照轨迹、再排选中的：两者重叠处（刚出发时同组的线叠在一起）在上面的得是选中的那条，
	// 与 Canvas 2D 先画对照、后画选中一致
	int instance = gl_InstanceID;
	int others = (nActive / ${cfg.optCount}) * (${cfg.optCount} - 1);
	int o = instance % ${cfg.optCount - 1};
	int r = instance >= others
		? (instance - others) * ${cfg.optCount} + sel
		: (instance / ${cfg.optCount - 1}) * ${cfg.optCount} + o + int(o >= sel);
	int k = gl_VertexID >> 1;
	float side = float(gl_VertexID & 1) * 2.0 - 1.0;
	// 每条轨迹 = 已记录的 n 个点 + 始终在动的粒子（第 n 个点，位置在 uniform 里）
	vec2 head = uHeads[r].xy;
	vec2 p1 = k == n ? head : texelFetch(uTrail, ivec2(k, r), 0).xy;
	vec2 p0 = k == 0 ? p1 : texelFetch(uTrail, ivec2(k - 1, r), 0).xy;
	vec2 p2 = k >= n - 1 ? head : texelFetch(uTrail, ivec2(k + 1, r), 0).xy;
	// 斜接接头：两段的方向法向相加、按夹角外推；急转弯处限制尖角长度
	vec2 d0 = p1 - p0;
	vec2 d1 = p2 - p1;
	if (dot(d0, d0) < 1e-9) d0 = d1;
	if (dot(d1, d1) < 1e-9) d1 = d0;
	if (dot(d0, d0) < 1e-9) d0 = d1 = vec2(1.0, 0.0);
	vec2 n0 = normalize(vec2(-d0.y, d0.x));
	vec2 n1 = normalize(vec2(-d1.y, d1.x));
	vec2 m = n0 + n1;
	float scale = 1.0;
	if (dot(m, m) > 1e-6) {
		m = normalize(m);
		scale = min(1.0 / max(dot(m, n1), 1e-3), 4.0);
	} else {
		m = n1; // 原路折返：按平接处理
	}
	bool isSel = instance >= others;
	// 颜色是 flat 的：三角形里取最后一个顶点的值。带里第 k 段（点 k → k+1）的两个三角形，最后一个
	// 顶点都属于点 k+1，所以每个顶点按"自己前面那一段"取档——Canvas 2D 里一段线整个属于它起点所在的档
	float q = (float(bucket(min(k - 1, n - 1), n)) + 1.0) * ${float(1 / BUCKETS)};
	float alpha = isSel ? ${float(cfg.selectedAlpha)} * q * q * uPointer.w : ${float(cfg.ghostAlpha)} * uPointer.w;
	vColor = vec4(isSel ? uAccent.rgb : uInk.rgb, alpha);
	vAcross = side;
	float halfWidth = isSel ? ${float(cfg.selectedWidth)} : ${float(cfg.ghostWidth)};
	halfWidth *= 0.5;
	vec2 pos = (p1 + m * (side * scale * halfWidth)) * uView.z;
	${toClip}
}`;
	const linesFrag = `${header}
in float vAcross;
flat in vec4 vColor;
out vec4 outColor;
void main() {
	// vAcross 在带的两侧为 ±1：按它每像素的变化量做一像素宽的抗锯齿
	float cov = clamp((1.0 - abs(vAcross)) / max(fwidth(vAcross), 1e-5) + 0.5, 0.0, 1.0);
	outColor = vec4(vColor.rgb, 1.0) * (vColor.a * cov);
}`;
	const spritesVert = `${header}
${common}
uniform sampler2D uTrail;
flat out vec2 vCenter; // 设备像素
flat out vec3 vShape; // 半径, 线宽的一半（设备像素）, 类型（0 实心 / 1 环 / 2 光晕）
flat out vec4 vColor;
${bucketFn}
void main() {
	int n = int(uCounts.x + 0.5);
	int nActive = int(uCounts.y + 0.5);
	int sel = int(uCounts.z + 0.5);
	int starts = int(uCounts.w + 0.5);
	int ndots = max(1, (n + ${cfg.dotEvery - 1}) / ${cfg.dotEvery});
	// 每组起点：ndots 个迭代点，外加档界处被下一档重复描的 ${BUCKETS - 1} 个
	int perStart = ndots + ${BUCKETS - 1};
	// 实例按绘制顺序排：起点环 → 迭代点 → 粒子（对照的小圆点，然后选中的实心核）→ 光晕 → 涟漪
	int i = gl_InstanceID;
	vec2 center = vec2(0.0);
	float radius = 0.0;
	float halfW = 0.0;
	float kind = 0.0;
	float alpha = 0.0;
	vec3 rgb = uInk.rgb;
	if (i < starts) {
		center = uStarts[i].xy;
		radius = ${float(cfg.startRadius)};
		halfW = ${float(cfg.startWidth)} * 0.5;
		kind = 1.0;
		alpha = ${float(cfg.startAlpha)} * uPointer.w;
	} else if ((i -= starts) < starts * perStart) {
		int s = i / perStart;
		int j = i - s * perStart;
		int k;
		float q;
		if (j < ndots) {
			k = j * ${cfg.dotEvery};
			q = (float(dotBucket(k, n)) + 1.0) * ${float(1 / BUCKETS)};
		} else {
			// 第 b 档从上一个 ${cfg.dotEvery} 的倍数画起，那个点已经属于前一档，会被再描一遍。
			// n < 2 时前面的档整档不画，没有这个重复
			int b = j - ndots + 1;
			int k0 = int(floor(float(b) * float(n - 1) * ${float(1 / BUCKETS)}));
			k = max(k0 - k0 % ${cfg.dotEvery}, 0);
			q = float(b + 1) * ${float(1 / BUCKETS)};
		}
		center = texelFetch(uTrail, ivec2(k, s * ${cfg.optCount} + sel), 0).xy;
		radius = ${float(cfg.dotRadius)};
		rgb = uAccent.rgb;
		alpha = (${float(cfg.dotAlpha[0])} + ${float(cfg.dotAlpha[1])} * q * q) * uPointer.w;
		if (n < 2 && j >= ndots) alpha = 0.0;
	} else if ((i -= starts * perStart) < nActive) {
		// 实例按绘制顺序排：先对照组的小圆点，后选中组的实心核（Canvas 2D 先画完所有对照轨迹再画选中的，
		// 刚出发时它们叠在一起，在上面的得是实心核）。编号办法与轨迹那条一样
		int others = (nActive / ${cfg.optCount}) * (${cfg.optCount} - 1);
		int o = i % ${cfg.optCount - 1};
		int racer = i < others
			? (i / ${cfg.optCount - 1}) * ${cfg.optCount} + o + int(o >= sel)
			: (i - others) * ${cfg.optCount} + sel;
		bool core = i >= others;
		center = uHeads[racer].xy;
		if (core) {
			radius = ${float(cfg.coreRadius)};
			rgb = uAccent.rgb;
			alpha = uPointer.w;
		} else {
			radius = ${float(cfg.ghostHeadRadius)};
			alpha = ${float(cfg.ghostHeadAlpha)} * uPointer.w;
		}
	} else if ((i -= nActive) < starts) {
		center = uHeads[i * ${cfg.optCount} + sel].xy;
		radius = ${float(cfg.haloRadius)};
		kind = 2.0;
		rgb = uAccent.rgb;
		alpha = ${float(cfg.haloAlpha)} * uPointer.w;
	} else {
		i -= starts;
		float k = uRipples[i].z;
		center = uRipples[i].xy;
		radius = ${float(cfg.rippleFrom)} + ${float(cfg.rippleSpan)} * (1.0 - pow(1.0 - k, 3.0));
		halfW = ${float(cfg.rippleWidth)} * 0.5;
		kind = 1.0;
		rgb = uAccent.rgb;
		alpha = ${float(cfg.rippleAlpha)} * pow(1.0 - k, 1.5);
	}
	float dpr = uView.z;
	vCenter = center * dpr;
	vShape = vec3(radius * dpr, halfW * dpr, kind);
	vColor = vec4(rgb, alpha);
	vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
	vec2 pos = (center + corner * (radius + halfW + 1.0)) * dpr; // 多留 1 CSS px 给抗锯齿
	${toClip}
}`;
	const spritesFrag = `${header}
${common}
${fragPx}
flat in vec2 vCenter;
flat in vec3 vShape;
flat in vec4 vColor;
out vec4 outColor;
void main() {
	float d = length(fragPx() - vCenter);
	float cov = vShape.z < 0.5
		? clamp(vShape.x - d + 0.5, 0.0, 1.0)
		: vShape.z < 1.5 ? clamp(vShape.y - abs(d - vShape.x) + 0.5, 0.0, 1.0)
		: max(1.0 - d / vShape.x, 0.0); // 光晕：中心最实、到边缘线性淡出
	outColor = vec4(vColor.rgb, 1.0) * (vColor.a * cov);
}`;
	return { fullscreen, field, terrain, composite, linesVert, linesFrag, spritesVert, spritesFrag };
};

const ATTRIBUTES: WebGLContextAttributes = {
	alpha: true,
	antialias: false, // 线与点都自己算抗锯齿
	depth: false,
	stencil: false,
	premultipliedAlpha: true,
	preserveDrawingBuffer: false,
	powerPreference: "low-power",
};

class HeroGl implements GlRenderer {
	private readonly gl: WebGL2RenderingContext;
	private readonly cfg: GlConfig;
	private readonly lay: Layout;
	/** 每帧整块写进 uniform 的数据 */
	private readonly data: Float32Array;
	/** 追加轨迹点时上传用的暂存区 */
	private readonly stage: Float32Array;
	private readonly swatch: CanvasRenderingContext2D;
	private progs!: Record<"field" | "terrain" | "composite" | "lines" | "sprites", WebGLProgram>;
	private fieldSizeLoc!: WebGLUniformLocation;
	private trailTex!: WebGLTexture;
	private ubo!: WebGLBuffer;
	private vao!: WebGLVertexArrayObject;
	private fieldTex: WebGLTexture | null = null;
	private fbo: WebGLFramebuffer | null = null; // 场纹理的渲染目标
	private texW = 0; // 场纹理尺寸（变了要重建）
	private texH = 0;
	private cacheTex: WebGLTexture | null = null; // 地形缓存，与帧缓冲一样大
	private cacheFbo: WebGLFramebuffer | null = null;
	private cacheW = 0;
	private cacheH = 0;
	private cacheStale = true; // 缓存里还没有可信的内容
	private terrainAt = Number.NEGATIVE_INFINITY; // 上一次重画地形缓存的时刻（ms）
	private viewW = 0; // 画布的设备像素尺寸（变了要重设视口）
	private viewH = 0;
	private lastN = 0; // 上次同步时每条轨迹的点数与环形缓冲的起点（点数为 0 = 还没传过）
	private lastHead = 0;
	private ink = ""; // 已解析进 uniform 的颜色
	private accent = "";
	private lost = false;
	/** 已退役：调用方离开首页时 dispose 过，显存里的对象已删，就等画布被摘掉后丢上下文（或被接回来） */
	private disposed = false;

	/**
	 * 把退役的渲染器接回来：调用方确认这张画布还要接着用（站内跳转没换成时，Astro 会在同一份 DOM 上
	 * 重新触发初始化）。只有上下文还活着才接得回来
	 */
	revive(): boolean {
		if (!this.disposed || this.gl.isContextLost()) return false;
		try {
			this.createObjects();
		} catch (e) {
			console.error("[hero] WebGL 渲染器接不回来", e);
			return false;
		}
		this.disposed = false;
		this.lost = false;
		this.lastN = 0; // 轨迹纹理随旧对象一起删了，调用方会从头传
		this.lastHead = 0;
		this.ink = this.accent = ""; // 颜色要重新解析
		this.cacheStale = true;
		return true;
	}
	private readonly onLost = (e: Event) => {
		e.preventDefault(); // 允许浏览器之后恢复上下文
		this.lost = true;
	};
	private readonly onRestored = () => {
		if (this.disposed) return; // 退役期间丢了又自己恢复：等接回来时再重建
		try {
			this.createObjects();
			this.lastN = 0;
			this.lastHead = 0;
			this.viewW = this.viewH = 0; // 触发视口重建
			this.texW = this.texH = this.cacheW = this.cacheH = 0;
			this.ink = this.accent = "";
			this.lost = false;
			this.cacheStale = true;
		} catch (e) {
			console.error("[hero] WebGL 上下文恢复失败", e);
			this.lost = true; // 恢复不了就保持空白，至少不反复报错
		}
	};

	constructor(canvas: HTMLCanvasElement, cfg: GlConfig, attached: boolean) {
		this.cfg = cfg;
		this.lay = layout(cfg);
		this.data = new Float32Array(this.lay.total);
		this.stage = new Float32Array(cfg.maxStarts * cfg.optCount * cfg.trailMax * 4);
		const gl = canvas.getContext("webgl2", ATTRIBUTES);
		if (!gl) throw new Error("WebGL2 unavailable");
		this.gl = gl;
		const swatch = document.createElement("canvas");
		swatch.width = swatch.height = 1;
		const sctx = swatch.getContext("2d", { willReadFrequently: true });
		if (!sctx) throw new Error("2D canvas unavailable");
		this.swatch = sctx;
		this.createObjects();
		this.ensureTarget(canvas.width, canvas.height); // 两个渲染目标都得建得出来，否则这台设备用不了
		if (attached) {
			// 挂在页面画布上的才管上下文丢失、才允许退役后接回来（探测用的离屏画布用不着）
			const el = gl.canvas as HTMLCanvasElement;
			el.addEventListener("webglcontextlost", this.onLost);
			el.addEventListener("webglcontextrestored", this.onRestored);
			retired.set(el, this);
		}
	}

	/** 一次渲染之后状态是否正常（探测用） */
	ok() {
		return !this.gl.isContextLost() && this.gl.getError() === this.gl.NO_ERROR;
	}

	private program(vert: string, frag: string): WebGLProgram {
		const gl = this.gl;
		const compile = (type: number, text: string) => {
			const shader = gl.createShader(type)!;
			gl.shaderSource(shader, text);
			gl.compileShader(shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
				const log = gl.getShaderInfoLog(shader);
				gl.deleteShader(shader);
				throw new Error(`hero shader: ${log ?? "compile failed"}`);
			}
			return shader;
		};
		const vs = compile(gl.VERTEX_SHADER, vert);
		let fs: WebGLShader;
		try {
			fs = compile(gl.FRAGMENT_SHADER, frag);
		} catch (e) {
			gl.deleteShader(vs);
			throw e;
		}
		const program = gl.createProgram()!;
		gl.attachShader(program, vs);
		gl.attachShader(program, fs);
		gl.linkProgram(program);
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			const log = gl.getProgramInfoLog(program);
			gl.deleteProgram(program);
			throw new Error(`hero program: ${log ?? "link failed"}`);
		}
		// uniform 块默认就绑在 0 号槽，不必再调 uniformBlockBinding（若某个程序没用到这个块，查块下标还会报 GL 错误）
		return program;
	}

	/** 建着色器、缓冲、纹理；上下文丢失后恢复时整个重建 */
	private createObjects() {
		const gl = this.gl;
		// 上下文恢复后此前启用的扩展会被清空，必须重新申请，否则 RGBA16F 帧缓冲不完整
		if (!gl.getExtension("EXT_color_buffer_half_float")) throw new Error("RGBA16F not renderable");
		const { cfg, lay } = this;
		const src = sources(cfg);
		this.progs = {
			field: this.program(src.fullscreen, src.field),
			terrain: this.program(src.fullscreen, src.terrain),
			composite: this.program(src.fullscreen, src.composite),
			lines: this.program(src.linesVert, src.linesFrag),
			sprites: this.program(src.spritesVert, src.spritesFrag),
		};
		this.fieldSizeLoc = gl.getUniformLocation(this.progs.field, "uFieldSize")!;

		// 轨迹点纹理：一个纹素一个点，行 = 粒子，列 = 第几个点
		this.trailTex = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.trailTex);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, cfg.trailMax, cfg.maxStarts * cfg.optCount);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

		// 三张纹理固定在 0 / 1 / 2 号单元（场 / 轨迹 / 地形缓存），之后每帧不再碰
		gl.useProgram(this.progs.terrain);
		gl.uniform1i(gl.getUniformLocation(this.progs.terrain, "uField")!, 0);
		gl.useProgram(this.progs.composite);
		gl.uniform1i(gl.getUniformLocation(this.progs.composite, "uField")!, 0);
		gl.uniform1i(gl.getUniformLocation(this.progs.composite, "uTerrain")!, 2);
		gl.useProgram(this.progs.lines);
		gl.uniform1i(gl.getUniformLocation(this.progs.lines, "uTrail")!, 1);
		gl.useProgram(this.progs.sprites);
		gl.uniform1i(gl.getUniformLocation(this.progs.sprites, "uTrail")!, 1);

		this.ubo = gl.createBuffer()!;
		gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
		gl.bufferData(gl.UNIFORM_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
		// 不随帧变的部分：每条等高线的线宽与透明度
		for (let k = 0; k < cfg.levels.length; k++) {
			this.data[lay.levelStyle.ofs + k * 4] = cfg.levels[k]!.width;
			this.data[lay.levelStyle.ofs + k * 4 + 1] = cfg.levels[k]!.alpha;
		}

		// 没有顶点属性：绑一个空的 VAO 即可
		this.vao = gl.createVertexArray()!;
		gl.bindVertexArray(this.vao);
		gl.enable(gl.BLEND);
		gl.clearColor(0, 0, 0, 0);
		// 场纹理与地形缓存随视口重建（上下文恢复时旧句柄已失效，不留脏引用）
		this.fieldTex = this.fbo = this.cacheTex = this.cacheFbo = null;
	}

	/** 场纹理与地形缓存（两个渲染目标）：按画布尺寸重建 */
	private ensureTarget(width: number, height: number) {
		const gl = this.gl;
		const texW = Math.max(1, Math.ceil(width / FIELD_STEP));
		const texH = Math.max(1, Math.ceil(height / FIELD_STEP));
		const cacheW = Math.max(1, gl.drawingBufferWidth);
		const cacheH = Math.max(1, gl.drawingBufferHeight);
		if (
			texW === this.texW &&
			texH === this.texH &&
			cacheW === this.cacheW &&
			cacheH === this.cacheH &&
			this.fieldTex
		) {
			return;
		}
		if (this.fieldTex) gl.deleteTexture(this.fieldTex);
		if (this.fbo) gl.deleteFramebuffer(this.fbo);
		if (this.cacheTex) gl.deleteTexture(this.cacheTex);
		if (this.cacheFbo) gl.deleteFramebuffer(this.cacheFbo);

		gl.activeTexture(gl.TEXTURE0);
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, texW, texH);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const fbo = this.targetFor(tex);
		gl.useProgram(this.progs.field);
		gl.uniform2f(this.fieldSizeLoc, texW, texH);

		gl.activeTexture(gl.TEXTURE2);
		const cache = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, cache);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, cacheW, cacheH);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const cacheFbo = this.targetFor(cache);

		gl.activeTexture(gl.TEXTURE1); // 之后每帧只往轨迹纹理上传数据：把 1 号单元留作当前单元
		this.fieldTex = tex;
		this.fbo = fbo;
		this.texW = texW;
		this.texH = texH;
		this.cacheTex = cache;
		this.cacheFbo = cacheFbo;
		this.cacheW = cacheW;
		this.cacheH = cacheH;
		this.cacheStale = true;
	}

	/** 给一张纹理配一个帧缓冲；这台设备渲染不了这种格式时抛错 */
	private targetFor(tex: WebGLTexture): WebGLFramebuffer {
		const gl = this.gl;
		const fbo = gl.createFramebuffer()!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
		const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		if (complete) return fbo;
		gl.deleteFramebuffer(fbo);
		gl.deleteTexture(tex);
		throw new Error("render target incomplete");
	}

	/** CSS 颜色 → sRGB 0..1：oklch 之类的写法交给 2D 画布解析，取到的和 Canvas 2D 版是同一个 8 位色 */
	private resolve(color: string, at: number) {
		const c = this.swatch;
		c.clearRect(0, 0, 1, 1);
		c.fillStyle = color;
		c.fillRect(0, 0, 1, 1);
		const px = c.getImageData(0, 0, 1, 1).data;
		const a = px[3]! / 255;
		const d = this.data;
		d[at] = (px[0]! / 255) * a;
		d[at + 1] = (px[1]! / 255) * a;
		d[at + 2] = (px[2]! / 255) * a;
	}

	/** 把新记录的轨迹点传上 GPU（重开一轮时从头传） */
	private syncTrails(frame: GlFrame, n: number) {
		const head = frame.racers[0]?.head ?? 0;
		const max = this.cfg.trailMax;
		// 轨迹写满之后点数不再变，但每记一个点整条轨迹都在环形缓冲里挪一格：那之后每次都得整条重传
		if (n === this.lastN && (n < max || head === this.lastHead)) return;
		const from = n < this.lastN || n >= max ? 0 : this.lastN;
		const count = n - from;
		const rows = frame.activeCount;
		if (count > 0 && rows > 0) {
			const stage = this.stage;
			for (let r = 0; r < rows; r++) {
				const t = frame.racers[r]!;
				for (let k = from; k < n; k++) {
					const src = (t.head + k) % max;
					const dst = (r * count + (k - from)) * 4;
					stage[dst] = t.tx[src]!;
					stage[dst + 1] = t.ty[src]!;
				}
			}
			this.gl.texSubImage2D(
				this.gl.TEXTURE_2D,
				0,
				from,
				0,
				count,
				rows,
				this.gl.RGBA,
				this.gl.FLOAT,
				stage,
			);
		}
		this.lastN = n;
		this.lastHead = head;
	}

	render(frame: GlFrame): void {
		if (this.lost) return;
		const gl = this.gl;
		const d = this.data;
		const { lay, cfg } = this;
		const viewW = gl.drawingBufferWidth;
		const viewH = gl.drawingBufferHeight;
		if (viewW !== this.viewW || viewH !== this.viewH) {
			gl.viewport(0, 0, viewW, viewH);
			this.viewW = viewW;
			this.viewH = viewH;
		}
		try {
			this.ensureTarget(frame.width, frame.height);
		} catch (e) {
			// 丢失事件是异步派发的：上下文刚丢、事件还没送到的那几帧里也会走到这里（此时
			// drawingBufferWidth 读到 0，像是尺寸变了）。不算故障——等事件到了按丢失处理，恢复后重建
			this.lost = true;
			if (gl.isContextLost()) return;
			console.error("[hero] WebGL 渲染目标建不出来，停画", e); // 画面停在上一帧，至少不每帧报错
			return;
		}

		// ── 每帧的 uniform：整块写进暂存区，一次上传 ──
		const starts = Math.min(frame.starts.length, cfg.maxStarts);
		const active = Math.min(frame.activeCount, cfg.maxStarts * cfg.optCount);
		const n = frame.racers[0]?.n ?? 0;
		d[lay.view.ofs] = frame.width;
		d[lay.view.ofs + 1] = frame.height;
		d[lay.view.ofs + 2] = frame.dpr;
		d[lay.view.ofs + 3] = frame.unit;
		d[lay.pointer.ofs] = frame.pointerX;
		d[lay.pointer.ofs + 1] = frame.pointerY;
		d[lay.pointer.ofs + 2] = frame.presence;
		d[lay.pointer.ofs + 3] = frame.env;
		d[lay.counts.ofs] = n;
		d[lay.counts.ofs + 1] = active;
		d[lay.counts.ofs + 2] = frame.selected;
		d[lay.counts.ofs + 3] = starts;
		if (frame.ink !== this.ink) {
			this.resolve(frame.ink, lay.ink.ofs);
			this.ink = frame.ink;
		}
		if (frame.accent !== this.accent) {
			this.resolve(frame.accent, lay.accent.ofs);
			this.accent = frame.accent;
		}
		const blobs = frame.blobs;
		for (let i = 0; i < BLOBS; i++) {
			const b = blobs[i]!;
			const at = lay.blobs.ofs + i * 4;
			d[at] = b.cx;
			d[at + 1] = b.cy;
			d[at + 2] = b.ampNow;
			d[at + 3] = b.invR2;
		}
		const well = blobs[BLOBS]!;
		d[lay.well.ofs] = well.cx;
		d[lay.well.ofs + 1] = well.cy;
		d[lay.well.ofs + 2] = well.ampNow;
		d[lay.well.ofs + 3] = well.invR2;
		for (let r = 0; r < active; r++) {
			d[lay.heads.ofs + r * 4] = frame.racers[r]!.state.x;
			d[lay.heads.ofs + r * 4 + 1] = frame.racers[r]!.state.y;
		}
		for (let s = 0; s < starts; s++) {
			d[lay.starts.ofs + s * 4] = frame.starts[s]!.x;
			d[lay.starts.ofs + s * 4 + 1] = frame.starts[s]!.y;
		}
		const ripples = Math.min(frame.ripples.length, cfg.maxRipples);
		for (let i = 0; i < ripples; i++) {
			const rp = frame.ripples[i]!;
			d[lay.ripples.ofs + i * 4] = rp.x;
			d[lay.ripples.ofs + i * 4 + 1] = rp.y;
			d[lay.ripples.ofs + i * 4 + 2] = rp.k;
		}
		gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d);
		this.syncTrails(frame, n);

		// ── 地形缓存：该更新才更新 ──
		if (this.terrainStale(frame)) {
			// 场与地形都是整像素覆盖写，不与缓存里的旧内容混合
			gl.blendFunc(gl.ONE, gl.ZERO);
			// 场纹理。视口保持画布大小：落在纹理范围之外的部分被裁掉，坐标仍一一对应
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
			gl.useProgram(this.progs.field);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.cacheFbo);
			gl.useProgram(this.progs.terrain);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			this.terrainAt = frame.now;
			this.cacheStale = false;
		}

		// ── 每帧的两步 ──
		// 1) 轨迹层：清空的画布上叠轨迹、迭代点、粒子、光晕、涟漪
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.useProgram(this.progs.lines);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (n + 1), active);
		// 每组起点一个起点环、ndots 个迭代点、档界处重复描的 BUCKETS - 1 个点、一个光晕；
		// 另加每个粒子一个小圆点或实心核、每个涟漪一个环。顺序须与精灵顶点着色器里的分支一致
		const ndots = Math.max(1, Math.ceil(n / cfg.dotEvery));
		const perStart = 2 + ndots + (BUCKETS - 1);
		gl.useProgram(this.progs.sprites);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, starts * perStart + active + ripples);
		// 2) 地形缓存垫在轨迹下面：已画好的轨迹留在帧缓冲里，混合模式取"画在已有内容之下"
		gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
		gl.useProgram(this.progs.composite);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	/** 这一帧要不要重画地形缓存：到点、颜色或尺寸刚变、停过一阵、刚恢复上下文 */
	private terrainStale(frame: GlFrame): boolean {
		// 留半毫秒容差：60Hz 下 3 帧是 49.9999ms 还是 50.0001ms 取决于浮点累加，差一点就会多等一帧
		return (
			frame.terrainDirty ||
			this.cacheStale ||
			frame.now - this.terrainAt >= frame.terrainEvery - 0.5
		);
	}

	dispose() {
		if (this.disposed) return;
		this.disposed = true;
		this.lost = true;
		const gl = this.gl;
		const canvas = gl.canvas as HTMLCanvasElement;
		for (const p of Object.values(this.progs)) gl.deleteProgram(p);
		gl.deleteTexture(this.trailTex);
		gl.deleteBuffer(this.ubo);
		gl.deleteVertexArray(this.vao);
		if (this.fieldTex) gl.deleteTexture(this.fieldTex);
		if (this.fbo) gl.deleteFramebuffer(this.fbo);
		if (this.cacheTex) gl.deleteTexture(this.cacheTex);
		if (this.cacheFbo) gl.deleteFramebuffer(this.cacheFbo);
		this.fieldTex = this.fbo = this.cacheTex = this.cacheFbo = null;
		// 上下文先不丢：画布的上下文类型一旦定下就改不了，站内跳转如果没换成，Astro 会在同一份 DOM 上
		// 重新触发初始化，丢了它这块画布就再也画不了。换页就在紧接着的几个微任务里完成，画布从文档里
		// 摘掉之后再丢，默认帧缓冲与上下文名额马上归还；一秒后还在文档里就当它还要用，留着
		const lose = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
		if (!canvas.isConnected) lose();
		else {
			const later = (delay: number) =>
				window.setTimeout(() => {
					if (!canvas.isConnected) lose();
					else if (delay === 0) later(1000);
				}, delay);
			later(0);
		}
	}
}

/**
 * 同一张画布上一次用过的渲染器。画布的上下文类型一旦定下就改不了：站内跳转没换成时 Astro 会在
 * 同一份 DOM 上重新触发初始化，这时新建不了（拿不到第二个上下文），得把上一份接回来用
 */
const retired = new WeakMap<HTMLCanvasElement, HeroGl>();

/** 接回这张画布上退役的渲染器（没有、或上下文已经丢了，都返回 null） */
function revive(canvas: HTMLCanvasElement): GlRenderer | null {
	const prev = retired.get(canvas);
	return prev?.revive() ? prev : null;
}

/** 探测：在一块离屏画布上把整套着色器编译、链接、渲染一遍，确认这台设备能用 */
function probe(cfg: GlConfig): { ok: boolean; why?: unknown } {
	const canvas = document.createElement("canvas");
	canvas.width = 64;
	canvas.height = 64;
	const racers = cfg.maxStarts * cfg.optCount;
	const racer = (): GlRacer => ({
		tx: new Float32Array(cfg.trailMax).fill(32),
		ty: new Float32Array(cfg.trailMax).fill(32),
		head: 0,
		n: 2,
		state: { x: 32, y: 32 },
	});
	try {
		const renderer = new HeroGl(canvas, cfg, false);
		try {
			renderer.render({
				width: 64,
				height: 64,
				dpr: 1,
				unit: 64,
				pointerX: 32,
				pointerY: 32,
				presence: 1,
				env: 1,
				now: 0,
				terrainEvery: 50,
				terrainDirty: true,
				ink: "#000",
				accent: "#f00",
				blobs: Array.from({ length: BLOBS + 1 }, () => ({
					cx: 32,
					cy: 32,
					ampNow: 1,
					invR2: 0.01,
				})),
				starts: [{ x: 8, y: 8 }],
				racers: Array.from({ length: racers }, racer),
				activeCount: racers,
				selected: 0,
				ripples: [{ x: 32, y: 32, k: 0.5 }],
			});
			return renderer.ok() ? { ok: true } : { ok: false, why: "gl error after probe render" };
		} finally {
			renderer.dispose();
		}
	} catch (e) {
		return { ok: false, why: e };
	}
}

/**
 * 给画布换上 WebGL 渲染。返回 null 表示这台设备用不了（没有 WebGL2、渲染不了半浮点纹理、
 * 着色器编译失败），调用方照旧用 Canvas 2D。
 */
export function createHeroGlRenderer(canvas: HTMLCanvasElement, cfg: GlConfig): GlRenderer | null {
	// 这张画布上刚退役的渲染器接得回来就接着用，不必再探测一遍
	const prev = revive(canvas);
	if (prev) return prev;
	const check = probe(cfg);
	if (!check.ok) {
		console.warn("[hero] WebGL 用不了，退回 Canvas 2D：", check.why);
		return null;
	}
	try {
		return new HeroGl(canvas, cfg, true);
	} catch (e) {
		console.error("[hero] WebGL 初始化失败", e);
		return null;
	}
}
