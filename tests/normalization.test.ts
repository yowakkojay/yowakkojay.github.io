import assert from "node:assert/strict";
import test from "node:test";
import { layerExample, layers, surfaces, trajectory } from "../src/utils/normalization.ts";

test("两组等高线示例从同一坐标出发，只有原始尺度的路径横穿谷底", () => {
	const [raw, scaled] = surfaces;
	assert.deepEqual(trajectory(raw, 0), trajectory(scaled, 0));
	for (const surface of surfaces) {
		const route = trajectory(surface, 40);
		assert.equal(route.length, 41);
		for (const [i, point] of route.entries()) {
			if (i === 0) continue;
			const prev = route[i - 1];
			assert.ok(prev);
			assert.ok(Math.hypot(point.x, point.y) < Math.hypot(prev.x, prev.y));
			assert.equal(point.x * prev.x < 0, surface === raw);
			if (surface === scaled) assert.ok(Math.abs(point.y * prev.x - prev.y * point.x) < 1e-10);
		}
	}
});

test("改变左上角只影响 BN 的第一列，或 LN、RMSNorm 的第一行", () => {
	for (const mode of layers) {
		const original = layerExample(2, mode).output;
		const updated = layerExample(-5, mode).output;
		for (const [i, row] of original.entries()) {
			for (const [j, num] of row.entries()) {
				const value = updated[i]?.[j];
				assert.ok(typeof value === "number" && Number.isFinite(value));
				assert.equal(num !== value, mode === "BN" ? j === 0 : i === 0);
			}
		}
		const group = mode === "BN" ? original.map((row) => row[0] ?? Number.NaN) : original[0];
		assert.ok(group);
		const mean = group.reduce((sum, n) => sum + n, 0) / group.length;
		assert.equal(Math.abs(mean) < 1e-9, mode !== "RMSNorm");
		assert.ok(Math.abs(group.reduce((sum, n) => sum + n * n, 0) / group.length - 1) < 1e-5);
	}
});
