import assert from "node:assert/strict";
import test from "node:test";
import { MERGE_LAST_STEP, MERGE_MEETING_STEP, mergeFrame } from "../src/utils/mergeExperiment.ts";

test("相等时的选择决定稳定性，切换规则不改变数值排序", () => {
	assert.deepEqual(mergeFrame(MERGE_LAST_STEP, "left-first").output, ["2", "4", "5", "5★"]);
	assert.deepEqual(mergeFrame(MERGE_LAST_STEP, "right-first").output, ["2", "4", "5★", "5"]);
	assert.deepEqual(mergeFrame(MERGE_MEETING_STEP, "left-first").left, ["5"]);
	assert.deepEqual(mergeFrame(MERGE_MEETING_STEP, "right-first").right, ["5★"]);
});

test("最后归并的每一步都保留四个元素，前后移动不修改快照", () => {
	for (const rule of ["left-first", "right-first"] as const) {
		for (let step = 5; step <= MERGE_LAST_STEP; step++) {
			const frame = mergeFrame(step, rule);
			assert.deepEqual([...frame.left, ...frame.right, ...frame.output].sort(), [
				"2",
				"4",
				"5",
				"5★",
			]);
		}
	}
	const frame = mergeFrame(10, "left-first");
	frame.output.reverse();
	assert.deepEqual(mergeFrame(10, "left-first").output, ["2", "4", "5", "5★"]);
	assert.equal(mergeFrame(-1, "left-first").stage, 0);
	assert.equal(mergeFrame(999, "right-first").stage, 5);
});
