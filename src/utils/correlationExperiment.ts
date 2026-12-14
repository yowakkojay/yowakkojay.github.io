export interface CorrelationPoint {
	x: number;
	y: number;
}
export type CorrelationExample = "positive" | "negative" | "curve" | "constant";
export function pearsonCorrelation(points: readonly CorrelationPoint[]): number | null {
	if (points.length < 2 || points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y)))
		return null;
	const mx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
	const my = points.reduce((sum, p) => sum + p.y, 0) / points.length;
	let xx = 0;
	let yy = 0;
	let xy = 0;
	for (const p of points) {
		const x = p.x - mx;
		const y = p.y - my;
		xx += x * x;
		yy += y * y;
		xy += x * y;
	}
	if (xx === 0 || yy === 0) return null;
	return Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
}
export function correlationExample(name: CorrelationExample): CorrelationPoint[] {
	return [-3, -2, -1, 0, 1, 2, 3].map((x) => ({
		x,
		y:
			name === "positive" ? x : name === "negative" ? -x : name === "curve" ? (x * x) / 1.5 - 3 : 0,
	}));
}
export function moveCorrelationPoint(
	point: CorrelationPoint,
	x: number,
	y: number,
): CorrelationPoint {
	return {
		x: Number.isFinite(x) ? Math.max(-3.5, Math.min(3.5, x)) : point.x,
		y: Number.isFinite(y) ? Math.max(-3.5, Math.min(3.5, y)) : point.y,
	};
}
