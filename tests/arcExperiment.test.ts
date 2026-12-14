import assert from "node:assert/strict";
import test from "node:test";
import { arcCells, frameComparisons } from "../src/utils/arcExperiment.ts";

test("ARC 提示对照第 3 步，只有右侧中间的蓝块与白色提示不符", () => {
	assert.equal(arcCells.filter((cell) => cell.clue !== "·").length, 8);
	assert.deepEqual(
		arcCells.filter((cell) => cell.mismatch),
		[{ clue: "白", color: "蓝", row: 2, col: 3, coordinate: "(46, 54)", mismatch: true }],
	);
});

test("忽略底栏后，第 3 步和第 38 步重合，第一次点击仍有 36 个像素变化", () => {
	assert.deepEqual(
		frameComparisons.map(({ blocks, footer }) => [blocks + footer, blocks]),
		[
			[52, 0],
			[38, 36],
		],
	);
});
