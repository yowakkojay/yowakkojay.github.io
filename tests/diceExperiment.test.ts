import assert from "node:assert/strict";
import test from "node:test";
import {
	addDiceGroups,
	diceChoices,
	emptyDiceState,
	maxGroups,
	meanBin,
	theoreticalHistogram,
} from "../src/utils/diceExperiment.ts";

test("exact fair-die distributions preserve probability and mean", () => {
	for (const dice of diceChoices) {
		const bins = theoreticalHistogram(dice);
		assert.ok(Math.abs(bins.reduce((a, b) => a + b, 0) - 1) < 1e-12);
		assert.ok(bins.every((value) => value >= 0));
		assert.ok(bins.every((v, i) => Math.abs(v - (bins.at(-1 - i) ?? 0)) < 1e-12));
		const mean = bins.reduce((acc, p, i) => acc + p * (1 + i / 10), 0);
		assert.ok(Math.abs(mean - 3.5) < 1e-12);
	}
	assert.equal(theoreticalHistogram(1).filter((value) => value > 0).length, 6);
	assert.ok(
		theoreticalHistogram(30)
			.filter((_, i) => Math.abs(i - meanBin(3.5)) <= 10)
			.reduce((a, b) => a + b, 0) > 0.99,
	);
});

test("simulation counts group means, is immutable, and caps work", () => {
	const initial = emptyDiceState();
	const low = addDiceGroups(initial, 30, () => 0);
	assert.equal(low.groups, 250);
	assert.equal(low.bins[meanBin(1)], 250);
	assert.equal(low.total / low.groups, 1);
	assert.equal(initial.groups, 0);
	const high = addDiceGroups(initial, 5, () => 0.99999);
	assert.equal(high.bins[meanBin(6)], 250);
	assert.equal(high.total / high.groups, 6);
	let calls = 0;
	const nearLimit = { ...emptyDiceState(), groups: maxGroups - 1 };
	const full = addDiceGroups(nearLimit, 30, () => {
		calls++;
		return 0.5;
	});
	assert.equal(calls, 30);
	assert.equal(full.groups, maxGroups);
	addDiceGroups(full, 30, () => {
		throw new Error("cap must prevent rolls");
	});
});
