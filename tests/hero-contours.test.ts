// biome-ignore-all lint/style/noNonNullAssertion: 基准是优化前画布代码的原样拷贝，采样数组下标都在循环边界之内
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	bucketCells,
	bucketContourCells,
	type ContourBounds,
	type ContourGrid,
	createContourBuckets,
	type PathSink,
	traceContour,
} from "../src/utils/heroContours.ts";

// 基准：优化前画布里的写法——每条等高线各扫一遍整个网格，整行都在同一侧时跳过。
// src/utils/heroContours.ts 的分桶追踪必须和它画出一模一样的线段（同样的格子、同样的顺序）
type ScannedGrid = ContourGrid & { rowMin: Float32Array; rowMax: Float32Array };

function traceScan(
	sink: PathSink,
	grid: ScannedGrid,
	L: number,
	i0: number,
	i1: number,
	j0: number,
	j1: number,
) {
	const { field, nx, cell, rowMin, rowMax } = grid;
	for (let j = j0; j < j1; j++) {
		const r0 = j * nx;
		const r1 = r0 + nx;
		if (L <= Math.min(rowMin[j]!, rowMin[j + 1]!) || L >= Math.max(rowMax[j]!, rowMax[j + 1]!)) {
			continue;
		}
		const y = j * cell;
		for (let i = i0; i < i1; i++) {
			const a = field[r0 + i]!;
			const b = field[r0 + i + 1]!;
			const c = field[r1 + i + 1]!;
			const d = field[r1 + i]!;
			const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
			if (idx === 0 || idx === 15) continue;
			const x = i * cell;
			const tx = x + ((L - a) / (b - a)) * cell;
			const ry = y + ((L - b) / (c - b)) * cell;
			const bx = x + ((L - d) / (c - d)) * cell;
			const ly = y + ((L - a) / (d - a)) * cell;
			switch (idx) {
				case 1:
				case 14:
					sink.moveTo(x, ly);
					sink.lineTo(bx, y + cell);
					break;
				case 2:
				case 13:
					sink.moveTo(bx, y + cell);
					sink.lineTo(x + cell, ry);
					break;
				case 3:
				case 12:
					sink.moveTo(x, ly);
					sink.lineTo(x + cell, ry);
					break;
				case 4:
				case 11:
					sink.moveTo(tx, y);
					sink.lineTo(x + cell, ry);
					break;
				case 6:
				case 9:
					sink.moveTo(tx, y);
					sink.lineTo(bx, y + cell);
					break;
				case 7:
				case 8:
					sink.moveTo(tx, y);
					sink.lineTo(x, ly);
					break;
				default: {
					const joined = (a + b + c + d) / 4 > L;
					const isolateTR = idx === 5 ? !joined : joined;
					if (isolateTR) {
						sink.moveTo(tx, y);
						sink.lineTo(x + cell, ry);
						sink.moveTo(x, ly);
						sink.lineTo(bx, y + cell);
					} else {
						sink.moveTo(tx, y);
						sink.lineTo(x, ly);
						sink.moveTo(bx, y + cell);
						sink.lineTo(x + cell, ry);
					}
				}
			}
		}
	}
}

// 画布的 23 条等高线档位，构造方式与 HeroCanvas 相同（累加步长带来的浮点误差也一致）
const heroLevels = () => {
	const out: number[] = [];
	for (let L = -3.2; L <= 1.2 + 1e-9; L += 0.2) out.push(L);
	return out;
};

// 记录 sink：把落点摊平成 [op, x, y, …]（op 0 = moveTo，1 = lineTo）
function recorder() {
	const ops: number[] = [];
	const sink: PathSink = {
		moveTo: (x, y) => {
			ops.push(0, x, y);
		},
		lineTo: (x, y) => {
			ops.push(1, x, y);
		},
	};
	return { ops, sink };
}

function prng(seed: number) {
	let s = seed;
	return () => {
		s = (s + 0x6d2b79f5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// 与画布同款的场：紧支撑核 (1 − r²/R²)³ 叠加；核彼此重叠，才会出现鞍点
function bumpField(nx: number, ny: number, cell: number, rnd: () => number): Float32Array {
	const field = new Float32Array(nx * ny);
	const w = nx * cell;
	const h = ny * cell;
	const count = 6 + Math.floor(rnd() * 12);
	for (let k = 0; k < count; k++) {
		const cx = rnd() * w;
		const cy = rnd() * h;
		const amp = rnd() * 4 - 2;
		const reach = (0.15 + rnd() * 0.35) * Math.min(w, h);
		const inv = 1 / (reach * reach);
		for (let j = 0; j < ny; j++) {
			const dy = j * cell - cy;
			for (let i = 0; i < nx; i++) {
				const dx = i * cell - cx;
				const q = 1 - (dx * dx + dy * dy) * inv;
				if (q > 0) field[j * nx + i] = field[j * nx + i]! + amp * q * q * q;
			}
		}
	}
	return field;
}

function makeGrid(field: Float32Array, nx: number, ny: number, cell: number): ScannedGrid {
	const rowMin = new Float32Array(ny);
	const rowMax = new Float32Array(ny);
	for (let j = 0; j < ny; j++) {
		let mn = Number.POSITIVE_INFINITY;
		let mx = Number.NEGATIVE_INFINITY;
		for (let i = 0; i < nx; i++) {
			const v = field[j * nx + i]!;
			if (v < mn) mn = v;
			if (v > mx) mx = v;
		}
		rowMin[j] = mn;
		rowMax[j] = mx;
	}
	return { field, nx, ny, cell, rowMin, rowMax };
}

// 全部格子的下标（升序），不走分桶时直接交给 traceContour
function allCells(grid: ContourGrid) {
	const out: number[] = [];
	for (let j = 0; j < grid.ny - 1; j++) {
		for (let i = 0; i < grid.nx - 1; i++) out.push(j * grid.nx + i);
	}
	return out;
}

// 场里鞍点格（四角编码 5 / 10）的数量：确认这个分支确实被比到了
function countSaddles(grid: ContourGrid, levels: readonly number[]) {
	const { field, nx, ny } = grid;
	let n = 0;
	for (const L of levels) {
		for (let j = 0; j < ny - 1; j++) {
			const r0 = j * nx;
			for (let i = 0; i < nx - 1; i++) {
				const idx =
					(field[r0 + i]! > L ? 8 : 0) |
					(field[r0 + i + 1]! > L ? 4 : 0) |
					(field[r0 + nx + i + 1]! > L ? 2 : 0) |
					(field[r0 + nx + i]! > L ? 1 : 0);
				if (idx === 5 || idx === 10) n++;
			}
		}
	}
	return n;
}

// 逐条等高线比对分桶追踪与朴素扫描的落点序列；返回线段总数
function assertSameContours(grid: ScannedGrid, levels: readonly number[], bounds?: ContourBounds) {
	const buckets = createContourBuckets(levels.length, grid.nx);
	bucketContourCells(grid, levels, buckets);
	return assertTracing(grid, levels, bounds, (k) => bucketCells(buckets, k));
}

// 同上，但格子列表由调用方给（不经过分桶）；返回线段总数
function assertTracing(
	grid: ScannedGrid,
	levels: readonly number[],
	bounds: ContourBounds | undefined,
	cellsFor: (k: number) => Int32Array,
) {
	let segments = 0;
	for (let k = 0; k < levels.length; k++) {
		const L = levels[k]!;
		const actual = recorder();
		traceContour(actual.sink, grid, L, cellsFor(k), bounds);
		const expected = recorder();
		traceScan(
			expected.sink,
			grid,
			L,
			bounds?.i0 ?? 0,
			bounds?.i1 ?? grid.nx - 1,
			bounds?.j0 ?? 0,
			bounds?.j1 ?? grid.ny - 1,
		);
		assert.deepEqual(actual.ops, expected.ops, `L=${L} 的线段不一致`);
		segments += actual.ops.length / 6; // 每段 = moveTo + lineTo
	}
	return segments;
}

test("分桶追踪与逐线扫描画出的线段逐段相同", () => {
	const rnd = prng(20261207);
	const levels = heroLevels();
	const sizes: [number, number, number][] = [
		[385, 257, 5],
		[241, 161, 8],
		[161, 107, 12],
		[61, 41, 12],
		[4, 3, 5],
		[2, 2, 5],
	];
	let segments = 0;
	let saddles = 0;
	for (const [nx, ny, cell] of sizes) {
		for (let n = 0; n < 5; n++) {
			const grid = makeGrid(bumpField(nx, ny, cell, rnd), nx, ny, cell);
			segments += assertSameContours(grid, levels);
			saddles += countSaddles(grid, levels);
		}
		// 白噪声场：每个格子四角的组合都会出现，鞍点格也不例外
		const noise = makeGrid(
			new Float32Array(nx * ny).map(() => rnd() * 2 - 1),
			nx,
			ny,
			cell,
		);
		segments += assertSameContours(noise, levels);
		saddles += countSaddles(noise, levels);
	}
	assert.ok(segments > 50_000, `segments=${segments}`);
	assert.ok(saddles > 1000, `saddles=${saddles}`);
});

test("只描指针周围一块（聚光）时，限定范围的结果也相同", () => {
	const rnd = prng(7);
	const grid = makeGrid(bumpField(241, 161, 5, rnd), 241, 161, 5);
	const levels = heroLevels();
	const shapes: ContourBounds[] = [
		{ i0: 0, i1: 0, j0: 0, j1: 0 }, // 空
		{ i0: 60, i1: 40, j0: 30, j1: 20 }, // 反向，也是空
		{ i0: 0, i1: grid.nx - 1, j0: 0, j1: grid.ny - 1 }, // 整幅
		{ i0: 120, i1: 121, j0: 80, j1: 81 }, // 一个格子
	];
	for (let n = 0; n < 300; n++) {
		const i0 = Math.floor(rnd() * grid.nx);
		const j0 = Math.floor(rnd() * grid.ny);
		shapes.push({
			i0,
			i1: Math.min(grid.nx - 1, i0 + Math.floor(rnd() * 80)),
			j0,
			j1: Math.min(grid.ny - 1, j0 + Math.floor(rnd() * 80)),
		});
	}
	let segments = 0;
	for (const bounds of shapes) segments += assertSameContours(grid, levels, bounds);
	assert.ok(segments > 5000, `segments=${segments}`);
});

test("鞍点格的两种连通方式都与朴素写法相同", () => {
	// 单格场（四角按行优先：左上、右上、左下、右下）与等高线 L；前三行四角编码是 5，后三行是 10
	const cases: [Float32Array, number][] = [
		[Float32Array.from([-1, 1, 1, -1]), 0], // 中心值等于 L
		[Float32Array.from([-1, 1, 1, -0.5]), 0], // 中心值大于 L
		[Float32Array.from([-2, 1, 1, -1.5]), 0], // 中心值小于 L
		[Float32Array.from([1, -1, -1, 1]), 0],
		[Float32Array.from([1, -1, -1, 2]), 0],
		[Float32Array.from([1, -1, -1, 0.5]), 0],
	];
	for (const [field, L] of cases) {
		assert.equal(assertSameContours(makeGrid(field, 2, 2, 7), [L]), 2, `[${field}] @ ${L}`);
	}
});

test("同一组桶经历扩容、空场和再次写入，仍只描当前帧的线段", () => {
	const nx = 64;
	const ny = 48;
	const levels = [-0.5, 0, 0.5];
	const buckets = createContourBuckets(levels.length, nx);
	const noise = prng(20261210);
	const dense = Float32Array.from({ length: nx * ny }, () => noise() * 2 - 1);
	const empty = new Float32Array(dense.length);
	for (const field of [dense, empty, bumpField(nx, ny, 5, noise), dense]) {
		const grid = makeGrid(field, nx, ny, 5);
		bucketContourCells(grid, levels, buckets);
		assertTracing(grid, levels, undefined, (k) => bucketCells(buckets, k));
	}
});

test("采样点恰好落在等高线上、整块平坦、整幅同侧时也一致", () => {
	const rnd = prng(42);
	const levels = [-1, -0.5, 0, 0.5, 1];
	// 整幅场值恒等于某条等高线：两边都不产生线段
	assert.equal(
		assertSameContours(makeGrid(new Float32Array(40 * 30).fill(0.5), 40, 30, 5), levels),
		0,
	);
	// 整幅高于 / 低于所有等高线
	assert.equal(
		assertSameContours(makeGrid(new Float32Array(40 * 30).fill(2), 40, 30, 5), levels),
		0,
	);
	assert.equal(
		assertSameContours(makeGrid(new Float32Array(40 * 30).fill(-2), 40, 30, 5), levels),
		0,
	);
	// 核的支撑之外场值恒为 0（0 是一条等高线）；再把一批采样点精确改成档位值
	const field = bumpField(120, 81, 5, rnd);
	for (let n = 0; n < 400; n++) {
		field[Math.floor(rnd() * field.length)] = levels[Math.floor(rnd() * levels.length)]!;
	}
	const grid = makeGrid(field, 120, 81, 5);
	assert.ok(assertSameContours(grid, levels) > 1000);
	// 不等距、带重复的档位；单条档位；没有档位
	assert.ok(assertSameContours(grid, [-0.73, 0, 0.001, 0.001, 0.4, 0.99]) > 1000);
	assert.ok(assertSameContours(grid, [0.001]) > 0);
	assert.equal(assertSameContours(grid, []), 0);
	// 不经过分桶、直接把全网格交给 traceContour：整幅与限定范围都和朴素写法相同
	const all = Int32Array.from(allCells(grid));
	const hero = heroLevels();
	assert.ok(assertTracing(grid, hero, undefined, () => all) > 5000);
	assert.ok(assertTracing(grid, hero, { i0: 60, i1: 70, j0: 40, j1: 50 }, () => all) > 0);
	assert.ok(assertTracing(grid, hero, { i0: 40, i1: 90, j0: 20, j1: 60 }, () => all) > 1000);
});
