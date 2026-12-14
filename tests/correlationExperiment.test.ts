import assert from "node:assert/strict";
import test from "node:test";
import {
	correlationExample,
	moveCorrelationPoint,
	pearsonCorrelation,
} from "../src/utils/correlationExperiment.ts";

test("symmetric nonlinear relationship has zero Pearson correlation", () => {
	const points = correlationExample("curve");
	assert.ok(Math.abs(pearsonCorrelation(points) ?? 1) < 1e-12);
	assert.ok(points[0] && points[3]);
	assert.notEqual(points[0].y, points[3].y);
});
test("perfect positive and negative linear examples", () => {
	assert.equal(pearsonCorrelation(correlationExample("positive")), 1);
	assert.equal(pearsonCorrelation(correlationExample("negative")), -1);
});
test("undefined correlation handles zero variance and invalid samples", () => {
	assert.equal(pearsonCorrelation(correlationExample("constant")), null);
	assert.equal(
		pearsonCorrelation([
			{ x: 0, y: 1 },
			{ x: 0, y: 2 },
		]),
		null,
	);
	assert.equal(pearsonCorrelation([]), null);
	assert.equal(
		pearsonCorrelation([
			{ x: Number.NaN, y: 0 },
			{ x: 1, y: 1 },
		]),
		null,
	);
});
test("dragging changes correlation and keeps points inside plot", () => {
	const points = correlationExample("curve");
	assert.ok(points[0]);
	points[0] = moveCorrelationPoint(points[0], -3, 0);
	assert.ok(Math.abs(pearsonCorrelation(points) ?? 0) > 0.1);
	assert.deepEqual(moveCorrelationPoint(points[0], -100, 100), { x: -3.5, y: 3.5 });
	assert.deepEqual(
		moveCorrelationPoint(points[0], Number.NaN, Number.POSITIVE_INFINITY),
		points[0],
	);
});
