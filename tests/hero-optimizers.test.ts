// biome-ignore-all lint/style/noNonNullAssertion: 取的都是轨迹数组里的位置，下标都在循环边界之内
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	type GradFn,
	HERO_OPTIMIZERS,
	heroEps,
	heroStepScale,
	type Optimizer,
	type OptState,
} from "../src/data/heroOptimizers.ts";

const byId = (id: string): Optimizer => {
	const opt = HERO_OPTIMIZERS.find((o) => o.id === id);
	assert.ok(opt, `没有 ${id} 这个方案`);
	return opt;
};

const fresh = (x: number, y: number): OptState => ({
	x,
	y,
	vx: 0,
	vy: 0,
	mx: 0,
	my: 0,
	sx: 0,
	sy: 0,
	t: 0,
});

// 一个谷的梯度：与 Hero 画布同一种紧支撑核 amp·(1 − r²/R²)³，谷底的曲率是 6·amp/R²
const bowl =
	(amp: number, radius: number): GradFn =>
	(x, y, out) => {
		const invR2 = 1 / (radius * radius);
		const q = 1 - (x * x + y * y) * invR2;
		if (q <= 0) {
			out.x = 0;
			out.y = 0;
			return;
		}
		const e = amp * q * q * 6 * invR2;
		out.x = -x * e;
		out.y = -y * e;
	};

// 宽屏自然谷、窄屏左谷和指针势阱
type Kernel = readonly [amp: number, sigma: number];
const VALLEY: Kernel = [-1.0, 0.26];
const COMPACT_VALLEY: Kernel = [-1.25, 0.19];
const WELL: Kernel = [-1.5, 0.19];
const KERNEL_REACH = 2.6;
const radiusOf = ([, sigma]: Kernel, unit: number) => sigma * unit * KERNEL_REACH;

const g = { x: 0, y: 0 };
/** 跑一轮（12 模拟秒 = 720 步），从半坡出发。返回每一步之后的坐标 */
const runRound = (opt: Optimizer, grad: GradFn, radius: number, eps: number, scale = 1) => {
	const s = fresh(radius * 0.5, radius * 0.3);
	const xs: number[] = [];
	const ys: number[] = [];
	for (let step = 0; step < 720; step++) {
		grad(s.x, s.y, g);
		opt.step(s, grad, g, eps, scale);
		xs.push(s.x);
		ys.push(s.y);
	}
	return { xs, ys };
};

test("窄屏同坡起跑一秒后，六种方案仍在下坡，快慢两端能分辨", () => {
	assert.equal(heroStepScale(560, false), 1);
	for (const unit of [288, 358, 370, 398]) {
		const radius = radiusOf(COMPACT_VALLEY, unit);
		const grad = bowl(COMPACT_VALLEY[0], radius);
		const distances = HERO_OPTIMIZERS.map((opt) => {
			const { xs, ys } = runRound(opt, grad, radius, heroEps(unit), heroStepScale(unit, true));
			return Math.hypot(xs[59]!, ys[59]!);
		});
		const near = Math.min(...distances);
		const far = Math.max(...distances);
		assert.ok(near > 20, `unit=${unit}：最快的点已离谷底不足 20px`);
		assert.ok(far < Math.hypot(0.5, 0.3) * radius, `unit=${unit}：还有点没出发`);
		assert.ok(far - near > 25, `unit=${unit}：最快和最慢的点相距过近`);
	}
});

/** 最后 60 步（1 模拟秒）里位置的活动范围（px） */
const tailRange = (xs: readonly number[], ys: readonly number[]) => {
	const span = (a: readonly number[]) => Math.max(...a.slice(-60)) - Math.min(...a.slice(-60));
	return Math.max(span(xs), span(ys));
};

test("RMSProp 在谷底停得下来：从宽屏到最窄的舞台，自然谷与指针势阱的陡度都一样", () => {
	for (const kernel of [VALLEY, WELL]) {
		for (const unit of [560, 358, 288]) {
			const radius = radiusOf(kernel, unit);
			const { xs, ys } = runRound(byId("rmsprop"), bowl(kernel[0], radius), radius, heroEps(unit));
			const range = tailRange(xs, ys);
			assert.ok(
				range < 0.01,
				`unit=${unit}、sigma=${kernel[1]}：最后一秒还在动，活动范围 ${range}px`,
			);
			const settled = Math.hypot(xs.at(-1)!, ys.at(-1)!);
			assert.ok(settled < 0.1, `unit=${unit}、sigma=${kernel[1]}：没下到谷底，离谷底 ${settled}px`);
		}
	}
});

test("ε 只防除零（1e-10）时 RMSProp 永远停不下来：每步都走满学习率，位置却只在原地折返", () => {
	const radius = radiusOf(VALLEY, 560);
	const { xs, ys } = runRound(byId("rmsprop"), bowl(VALLEY[0], radius), radius, 1e-10);
	const n = xs.length;
	let path = 0; // 最后 1 秒走过的路程
	for (let k = n - 60; k < n; k++) path += Math.hypot(xs[k]! - xs[k - 1]!, ys[k]! - ys[k - 1]!);
	const range = tailRange(xs, ys);
	// 每一秒都走出上百像素，活动范围却只有学习率（1.4px）那么大：在对角线上来回跳
	assert.ok(path > 100, `最后 1 秒只走了 ${path.toFixed(1)}px`);
	assert.ok(range > 1 && range < 2, `活动范围 ${range.toFixed(2)}px，不是学习率那个量级`);
});

test("ε 不改坡上的走法：梯度远大于 ε 的半坡上，头一秒走过的路程相差不到一成半", () => {
	const radius = radiusOf(VALLEY, 560);
	const walk = (eps: number) => {
		const { xs, ys } = runRound(byId("rmsprop"), bowl(VALLEY[0], radius), radius, eps);
		let path = 0;
		for (let k = 1; k <= 60; k++) path += Math.hypot(xs[k]! - xs[k - 1]!, ys[k]! - ys[k - 1]!);
		return path;
	};
	const plain = walk(1e-10);
	const floored = walk(heroEps(560));
	assert.ok(
		Math.abs(floored - plain) < plain * 0.15,
		`${plain.toFixed(1)}px 对 ${floored.toFixed(1)}px`,
	);
});

test("六个方案带着 ε 都能正常走一轮", () => {
	const radius = radiusOf(VALLEY, 560);
	for (const opt of HERO_OPTIMIZERS) {
		const { xs, ys } = runRound(opt, bowl(VALLEY[0], radius), radius, heroEps(560));
		assert.ok(
			xs.every((x) => Number.isFinite(x)) && ys.every((y) => Number.isFinite(y)),
			`${opt.name} 走出了 NaN`,
		);
	}
});
