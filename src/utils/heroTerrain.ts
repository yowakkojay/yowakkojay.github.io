// biome-ignore-all lint/style/noNonNullAssertion: 地形核和坐标数组的访问均在布局定义的边界内
import type { GradFn, Vec2 } from "@/data/heroOptimizers";
import type { GlBlob } from "./heroGl";

const TAU = Math.PI * 2;
const KERNEL_REACH = 2.6; // 峰/谷核的支撑半径（× sigma）；核在边界处值与一二阶导都为 0
const WELL_AMP = -1.5; // 指针势阱深度（负 = 极小值）
const WELL_SIGMA = 0.19; // 指针势阱半径（× unit）

interface Blob {
	u: number;
	v: number;
	amp: number;
	sigma: number;
	ru: number;
	rv: number;
	wu: number;
	wv: number;
	pu: number;
	pv: number;
	wa: number;
	pa: number;
	// 每帧写入
	cx: number;
	cy: number;
	ampNow: number;
	reach: number; // 支撑半径 R
	invR2: number; // 1 / R²
}

// 地形骨架（归一化坐标）：谷（负）与峰（正）交错。上半部分是标题文字背后的远山，
// 下半部分是舞台：峰在上、谷在下，粒子从峰滚进谷。
type Layout = ReadonlyArray<readonly [u: number, v: number, amp: number, sigma: number]>;
const BLOB_LAYOUT: Layout = [
	[0.2, 0.68, -1.0, 0.26],
	[0.52, 0.82, -1.1, 0.28],
	[0.84, 0.64, -0.9, 0.25],
	[0.37, 0.52, 0.8, 0.22],
	[0.69, 0.5, 0.7, 0.21],
	[0.04, 0.94, 0.5, 0.18],
	[0.96, 0.94, 0.5, 0.18],
	[0.36, 0.98, 0.4, 0.16],
	[0.3, 0.16, -0.6, 0.22],
	[0.72, 0.2, 0.6, 0.22],
	[0.93, 0.2, -0.5, 0.2],
	[0.07, 0.24, 0.5, 0.2],
];

// 窄屏上三个宽谷会叠成同一个低点。改成高低错开的双谷，中间留一道山脊。
// 前两项是选起点时参考的谷，其余仍共用原来的 12 个核和同一套绘制。
const COMPACT_LAYOUT: Layout = [
	[0.24, 0.71, -1.25, 0.19],
	[0.75, 0.77, -1.35, 0.2],
	[0.5, 0.69, 0.65, 0.15],
	[0.02, 0.6, 0.72, 0.17],
	[0.5, 0.44, 1.1, 0.22],
	[0.06, 0.95, 0.6, 0.19],
	[0.98, 0.56, 0.6, 0.18],
	[0.46, 0.97, 0.55, 0.19],
	...BLOB_LAYOUT.slice(8),
];

const makeBlob = (u: number, v: number, amp: number, sigma: number): Blob => ({
	u,
	v,
	amp,
	sigma,
	ru: 0.07 + Math.random() * 0.07,
	rv: 0.07 + Math.random() * 0.07,
	wu: (0.12 + Math.random() * 0.16) * (Math.random() < 0.5 ? -1 : 1),
	wv: (0.12 + Math.random() * 0.16) * (Math.random() < 0.5 ? -1 : 1),
	pu: Math.random() * TAU,
	pv: Math.random() * TAU,
	wa: 0.2 + Math.random() * 0.25,
	pa: Math.random() * TAU,
	cx: 0,
	cy: 0,
	ampNow: 0,
	reach: 0,
	invR2: 0,
});

// 两个渲染器共用同一张地形。下一帧的采样只写入暂存区，不改变当前梯度。
export function createTerrain() {
	let width = 0;
	let height = 0;
	let unit = 0;
	let compact = false;
	let drift = 0;
	const starts: Vec2[] = [];
	const g: Vec2 = { x: 0, y: 0 };
	const blobs: Blob[] = BLOB_LAYOUT.map(([u, v, amp, sigma]) => makeBlob(u, v, amp, sigma));
	const well = makeBlob(0, 0, WELL_AMP, WELL_SIGMA); // 指针势阱：数组末位
	blobs.push(well);

	// 下一张快照的暂存区，只在 WebGL 更新场纹理时填充
	const blobsNext: GlBlob[] = BLOB_LAYOUT.map(() => ({ cx: 0, cy: 0, ampNow: 0, invR2: 0 }));

	const resize = (w: number, h: number, scale: number, narrow: boolean) => {
		width = w;
		height = h;
		unit = scale;
		compact = narrow;
		// 小屏谷间距短，限制峰谷游走，避免重叠。
		drift = compact ? unit * 0.4 : unit;
		const layout = compact ? COMPACT_LAYOUT : BLOB_LAYOUT;
		for (let i = 0; i < layout.length; i++) {
			const b = blobs[i]!;
			[b.u, b.v, b.amp, b.sigma] = layout[i]!;
		}
		for (const b of blobs) {
			b.reach = b.sigma * unit * KERNEL_REACH;
			b.invR2 = 1 / (b.reach * b.reach);
		}
	};
	// 地形核在 t 时刻的位置与幅度：模拟时间的闭式函数，没有累积漂移
	const poseAt = (b: Blob, t: number, out: { cx: number; cy: number; ampNow: number }) => {
		out.cx = b.u * width + Math.cos(b.wu * t + b.pu) * b.ru * drift;
		out.cy = b.v * height + Math.sin(b.wv * t + b.pv) * b.rv * drift;
		out.ampNow = b.amp * (0.86 + 0.14 * Math.sin(b.wa * t + b.pa));
	};
	const layoutBlobs = (t: number, pointer: Vec2 & { presence: number }) => {
		for (let i = 0; i < BLOB_LAYOUT.length; i++) poseAt(blobs[i]!, t, blobs[i]!);
		well.cx = pointer.x;
		well.cy = pointer.y;
		well.ampNow = WELL_AMP * pointer.presence;
	};

	const fieldAt = (x: number, y: number) => {
		let f = 0;
		for (const b of blobs) {
			if (b.ampNow === 0) continue;
			const dx = x - b.cx;
			const dy = y - b.cy;
			const q = 1 - (dx * dx + dy * dy) * b.invR2;
			if (q > 0) f += b.ampNow * q * q * q;
		}
		return f;
	};

	const gradAt: GradFn = (x, y, out) => {
		let gx = 0;
		let gy = 0;
		for (const b of blobs) {
			if (b.ampNow === 0) continue;
			const dx = x - b.cx;
			const dy = y - b.cy;
			const q = 1 - (dx * dx + dy * dy) * b.invR2;
			if (q <= 0) continue;
			const e = b.ampNow * q * q * 6 * b.invR2;
			gx -= dx * e;
			gy -= dy * e;
		}
		out.x = gx;
		out.y = gy;
	};

	// 挑起点：都落在舞台里的山坡上（滚落路径最长），坡度要够陡（山顶附近梯度趋零，
	// 自适应方法会在那里打转），彼此拉开距离（每组六条轨迹各自成簇）
	const pickStarts = (startCount: number, textH: number) => {
		starts.length = 0;
		const y0 = compact
			? Math.max(textH + 42, height * 0.51)
			: Math.min(textH + 0.09 * unit, height * 0.62);
		const span = compact ? height * 0.1 : Math.max(24, height - 0.12 * unit - y0);
		const candidates = compact ? 12 : 40;
		for (let k = 0; k < startCount; k++) {
			const valley = blobs[k]!;
			let best = Number.NEGATIVE_INFINITY;
			let bx = width / 2;
			let by = y0 + span / 2;
			for (let c = 0; c < candidates; c++) {
				const x = compact
					? (0.2 + k * 0.4 + Math.random() * 0.2) * width
					: (0.06 + Math.random() * 0.88) * width;
				const y = y0 + Math.random() * span;
				gradAt(x, y, g);
				let score = fieldAt(x, y);
				if (compact) {
					// 优先选朝向各自谷底的下坡，之后完全由六种优化器自己走。
					const dx = valley.cx - x;
					const dy = valley.cy - y;
					const downhill = -(dx * g.x + dy * g.y) / Math.max(1, Math.hypot(dx, dy));
					score += Math.min(1, (downhill * unit) / 2);
				} else {
					if (Math.hypot(g.x, g.y) < 1.5e-3) score -= 1;
					for (const s of starts) {
						if (Math.hypot(s.x - x, s.y - y) < 0.3 * width) score -= 2;
					}
				}
				if (score > best) {
					best = score;
					bx = x;
					by = y;
				}
			}
			starts.push({ x: bx, y: by });
		}
	};

	const snapshot = (time: number) => {
		for (let i = 0; i < blobsNext.length; i++) {
			poseAt(blobs[i]!, time, blobsNext[i]!);
			blobsNext[i]!.invR2 = blobs[i]!.invR2;
		}
		return blobsNext;
	};
	return { blobs, starts, resize, layoutBlobs, snapshot, pickStarts, gradAt };
}
