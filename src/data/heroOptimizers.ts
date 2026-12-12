// Hero 画布里同场"赛跑"的几种梯度下降方案。
//
// 更新式都是教科书里的标准写法，只有学习率 η 的单位换成了"画布像素 / 步"
// （模拟时钟每秒迭代 60 步，倍速只改变真实时间里每秒走多少步），数值是为了让六种
// 方案在十几秒内把各自的脾气表现出来而调的，并不代表真实训练里的取值。
//
// ε 是梯度的下限。AdaGrad 与 Adam 里它只管防去除零；RMSProp 必须取一个有意义的值：它的步长是
// η·∇L/√s，谷底附近 ∇L → 0 时 s 跟着 → 0，比值始终是 ±1，步长恒等于 η——粒子会以学习率为幅度
// 在极小值两侧每步折返，永远停不下来（每秒 60 步，看上去就是每秒 30 次的抖动）。ε 大过谷底附近的
// 梯度之后，那里的步长重新与 ∇L 成正比，像普通梯度下降一样收敛。梯度的尺度随舞台尺寸变，所以
// 由调用方按舞台算好传进来（见 heroEps）。

export interface Vec2 {
	x: number;
	y: number;
}

/** 优化器状态：参数 θ、动量 v、一阶矩 m、梯度平方的累积 s、步数 t */
export interface OptState extends Vec2 {
	vx: number;
	vy: number;
	mx: number;
	my: number;
	sx: number;
	sy: number;
	t: number;
}

export type GradFn = (x: number, y: number, out: Vec2) => void;

/**
 * 走一步：g 是已经算好的 ∇L(θ)，把状态推进到下一步（Nesterov 需要自己再取一次梯度）。
 * eps 是梯度的下限（heroEps），目前只有 RMSProp 用它。
 * scale 是画布相对参考地形的长度比例。缩小到 scale 倍时，同一段坡上的梯度会变成
 * 1/scale 倍，所以直接使用梯度的学习率要乘 scale²，已归一化梯度的只乘 scale。
 */
export type OptStep = (s: OptState, grad: GradFn, g: Vec2, eps: number, scale?: number) => void;

export interface Optimizer {
	id: string;
	name: string;
	/** 更新式，等宽字体展示；每一步（状态的更新、参数的更新）各占一行 */
	rule: readonly string[];
	/** 一句话说明它"看起来"是什么脾气 */
	note: string;
	step: OptStep;
}

const EPS = 1e-10;

/**
 * 梯度的下限 ε，按舞台的 unit 缩放：地形核的支撑半径与 unit 成正比，梯度的尺度（场值 / 像素）
 * 与 1/unit² 成正比。3e-4 对应宽屏的 unit = 560——坡上的梯度多在 1e-3 以上，步长至多少两三成；谷底
 * 附近梯度掉到 1e-4 以下，步长缩到四分之一以内，跟着梯度一起收敛。取值是拿赛跑模拟扫出来的（见
 * tests/hero-optimizers.test.ts）：unit = 560 / 358 / 288 三档、有没有指针势阱（它的曲率是谷的 3 倍）
 * 都能停稳，再小就还会折返，再大则缓坡上走得慢，下到谷底明显变晚
 */
export const heroEps = (unit: number) => 3e-4 * (560 / unit) ** 2;

// 窄屏的坡更短也更陡，按 560px 参考尺度缩放后再减半，给分叉和回摆留时间。
export const heroStepScale = (unit: number, compact: boolean) => (compact ? unit / 560 / 2 : 1);

export const HERO_OPTIMIZERS: readonly Optimizer[] = [
	{
		id: "sgd",
		name: "SGD",
		rule: ["θ ← θ − η·∇L(θ)"],
		note: "只看当前梯度：最稳，也最慢",
		step: (s, _grad, g, _eps, scale = 1) => {
			const eta = 200 * scale * scale;
			s.x -= eta * g.x;
			s.y -= eta * g.y;
		},
	},
	{
		id: "momentum",
		name: "Momentum",
		rule: ["v ← β·v − η·∇L(θ)", "θ ← θ + v"],
		note: "攒着速度冲下去，越过谷底再荡回来",
		step: (s, _grad, g, _eps, scale = 1) => {
			const eta = 60 * scale * scale;
			s.vx = 0.95 * s.vx - eta * g.x;
			s.vy = 0.95 * s.vy - eta * g.y;
			s.x += s.vx;
			s.y += s.vy;
		},
	},
	{
		id: "nesterov",
		name: "Nesterov",
		rule: ["v ← β·v − η·∇L(θ + β·v)", "θ ← θ + v"],
		note: "先按速度探头、再迈步：比动量更急",
		step: (s, grad, g, _eps, scale = 1) => {
			grad(s.x + 0.95 * s.vx, s.y + 0.95 * s.vy, g);
			const eta = 60 * scale * scale;
			s.vx = 0.95 * s.vx - eta * g.x;
			s.vy = 0.95 * s.vy - eta * g.y;
			s.x += s.vx;
			s.y += s.vy;
		},
	},
	{
		id: "adagrad",
		name: "AdaGrad",
		rule: ["s ← s + ∇L²", "θ ← θ − η·∇L / (√s + ε)"],
		note: "步子越走越小，很快停在半路",
		step: (s, _grad, g, _eps, scale = 1) => {
			const eta = 6 * scale;
			s.sx += g.x * g.x;
			s.sy += g.y * g.y;
			s.x -= (eta * g.x) / (Math.sqrt(s.sx) + EPS);
			s.y -= (eta * g.y) / (Math.sqrt(s.sy) + EPS);
		},
	},
	{
		id: "rmsprop",
		name: "RMSProp",
		rule: ["s ← ρ·s + (1−ρ)·∇L²", "θ ← θ − η·∇L / (√s + ε)"],
		note: "只看近期梯度定步长：缓坡上也不减速，到谷底停稳",
		step: (s, _grad, g, eps, scale = 1) => {
			const eta = 1.4 * scale;
			s.sx = 0.9 * s.sx + 0.1 * g.x * g.x;
			s.sy = 0.9 * s.sy + 0.1 * g.y * g.y;
			s.x -= (eta * g.x) / (Math.sqrt(s.sx) + eps);
			s.y -= (eta * g.y) / (Math.sqrt(s.sy) + eps);
		},
	},
	{
		id: "adam",
		name: "Adam",
		rule: ["m ← β₁·m + (1−β₁)·∇L", "s ← β₂·s + (1−β₂)·∇L²", "θ ← θ − η·m̂ / (√ŝ + ε)"],
		note: "动量加自适应：又快又顺",
		step: (s, _grad, g, _eps, scale = 1) => {
			const eta = 1.6 * scale;
			s.t++;
			s.mx = 0.9 * s.mx + 0.1 * g.x;
			s.my = 0.9 * s.my + 0.1 * g.y;
			s.sx = 0.999 * s.sx + 0.001 * g.x * g.x;
			s.sy = 0.999 * s.sy + 0.001 * g.y * g.y;
			const mh = 1 - 0.9 ** s.t;
			const sh = 1 - 0.999 ** s.t;
			s.x -= (eta * (s.mx / mh)) / (Math.sqrt(s.sx / sh) + EPS);
			s.y -= (eta * (s.my / mh)) / (Math.sqrt(s.sy / sh) + EPS);
		},
	},
];

export const HERO_DEFAULT_OPTIMIZER = "momentum";
