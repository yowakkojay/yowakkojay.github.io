import assert from "node:assert/strict";
import test from "node:test";
import { groupAdvantages, REWARD_EPSILON, rewardPresets } from "../src/utils/rewardExperiment.ts";

test("single correct answer uses population standard deviation and stabilizer", () => {
	const result = groupAdvantages([1, 0, 0, 0]);
	assert.equal(result.mean, 0.25);
	assert.equal(result.std, Math.sqrt(3 / 16));
	assert.equal(result.advantages[0], 0.75 / (Math.sqrt(3 / 16) + REWARD_EPSILON));
	assert.ok(Math.abs(result.advantages.reduce((a, b) => a + b, 0)) < 1e-12);
});
test("equal rewards remain finite with zero advantage", () => {
	for (const score of [0, 0.1, 1.1]) {
		assert.deepEqual(groupAdvantages([score, score, score, score]).advantages, [0, 0, 0, 0]);
	}
});
test("format-only rewards favor wrong answers too", () => {
	const result = groupAdvantages(rewardPresets[2].scores);
	assert.ok((result.advantages[1] ?? 0) > 0);
	assert.ok((result.advantages[2] ?? 0) < 0);
});
test("common offset preserves advantage and invalid input is rejected", () => {
	const first = groupAdvantages([1, 0, 0, 0]).advantages;
	const shifted = groupAdvantages([2, 1, 1, 1]).advantages;
	assert.deepEqual(first, shifted);
	assert.throws(() => groupAdvantages([]), RangeError);
	assert.throws(() => groupAdvantages([Number.NaN]), RangeError);
});
