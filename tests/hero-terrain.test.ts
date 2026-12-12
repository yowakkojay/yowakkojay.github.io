import assert from "node:assert/strict";
import { test } from "node:test";
import { createTerrain } from "../src/utils/heroTerrain.ts";

const pointer = { x: 0, y: 0, presence: 0 };

test("窄屏两组起点分居左右且避开标题，来回切换宽度不残留旧起点", () => {
	const terrain = createTerrain();
	for (const narrow of [true, false, true]) {
		const width = narrow ? 370 : 960;
		terrain.resize(width, 620, narrow ? 370 : 560, narrow);
		terrain.layoutBlobs(2, pointer);
		terrain.pickStarts(narrow ? 2 : 3, 230);
		assert.equal(terrain.starts.length, narrow ? 2 : 3);
		for (const [i, start] of terrain.starts.entries()) {
			assert.ok(start.y > 230 && start.y < 620);
			if (narrow) {
				const min = (0.2 + i * 0.4) * width;
				assert.ok(start.x >= min && start.x <= min + 0.2 * width);
			}
		}
	}
});

test("预采样下一帧复用缓存，不改变当前地形、指针或优化器梯度", () => {
	const terrain = createTerrain();
	terrain.resize(370, 620, 370, true);
	terrain.layoutBlobs(1, { x: 140, y: 360, presence: 1 });
	const before = structuredClone(terrain.blobs);
	const gradient = { x: 0, y: 0 };
	terrain.gradAt(160, 390, gradient);
	assert.ok(Math.hypot(gradient.x, gradient.y) > 0);
	const next = terrain.snapshot(2);
	assert.equal(terrain.snapshot(3), next);
	assert.deepEqual(terrain.blobs, before);
	const after = { x: 0, y: 0 };
	terrain.gradAt(160, 390, after);
	assert.deepEqual(after, gradient);
	terrain.layoutBlobs(3, pointer);
	assert.deepEqual(
		next,
		terrain.blobs.slice(0, -1).map(({ cx, cy, ampNow, invR2 }) => ({ cx, cy, ampNow, invR2 })),
	);
});
