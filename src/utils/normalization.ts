// 两个不相关、已中心化的特征。用参数相对最优解的偏差作坐标。
export const surfaces = [
	{ label: "原始尺度", a: 10, b: 0.4 },
	{ label: "标准化后", a: 1, b: 1 },
] as const;
export const learningRate = 0.18;
export const initialSteps = 12;
export const firstValue = 2;
export const layers = ["BN", "LN", "RMSNorm"] as const;
export type Layer = (typeof layers)[number];

export function trajectory(surface: (typeof surfaces)[number], steps: number) {
	const { a, b } = surface;
	let x = -0.72;
	let y = 0.84;
	const points = [{ x, y }];
	for (let i = 0; i < steps; i++) {
		x -= learningRate * a * x;
		y -= learningRate * b * y;
		points.push({ x, y });
	}
	return points;
}

// 显示平面和数学坐标等比例，避免把圆形的等高线拉成椭圆。
export function plotPoints(surface: (typeof surfaces)[number], steps: number) {
	return trajectory(surface, steps).map(({ x, y }) => ({
		cx: (158 + 112 * x).toFixed(2),
		cy: (132 - 112 * y).toFixed(2),
	}));
}

export function layerExample(first: number, mode: Layer) {
	const input = [
		[first, 4, 6, 8],
		[1, 3, 2, 5],
		[4, 2, 5, 1],
	];
	const output = input.map((row) =>
		row.map((value, col) => {
			const group = mode === "BN" ? input.map((sample) => sample[col] ?? 0) : row;
			const mean = mode === "RMSNorm" ? 0 : group.reduce((sum, v) => sum + v, 0) / group.length;
			const meanSquare = group.reduce((sum, v) => sum + (v - mean) ** 2, 0) / group.length;
			return (value - mean) / Math.sqrt(meanSquare + 1e-5);
		}),
	);
	return { input, output };
}
