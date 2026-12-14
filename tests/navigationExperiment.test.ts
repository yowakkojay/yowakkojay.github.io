import assert from "node:assert/strict";
import test from "node:test";
import {
	createNavigation,
	navCanMove,
	navDistance,
	navigationMetrics,
	navigationPreset,
	navigationStep,
} from "../src/utils/navigationExperiment.ts";

test("walls require the doorway, including distance measurement", () => {
	assert.equal(navCanMove({ x: 3, y: 1 }, { x: 4, y: 1 }), false);
	assert.equal(navDistance({ x: 3, y: 1 }, { x: 4, y: 1 }), 10.5);
});
test("initial stop fails; turns and collisions add no path length", () => {
	let s = createNavigation();
	s = navigationStep(s, "left");
	for (let i = 0; i < 6; i++) s = navigationStep(s, "forward");
	assert.equal(s.blocked, true);
	assert.equal(navigationMetrics(s).length, 6);
	assert.equal(navigationMetrics(navigationStep(createNavigation(), "stop")).sr, 0);
});
test("direct, passing and detour illustrate distinct scores", () => {
	const direct = navigationMetrics(navigationPreset("direct"));
	const pass = navigationMetrics(navigationPreset("pass"));
	const detour = navigationMetrics(navigationPreset("detour"));
	assert.equal(direct.spl, 1);
	assert.equal(direct.ne, 0);
	assert.equal(pass.os, 1);
	assert.equal(pass.sr, 0);
	assert.equal(pass.spl, 0);
	assert.equal(detour.sr, 1);
	assert.ok(detour.spl < direct.spl);
	assert.equal(direct.shortest, 12);
});
test("three metre boundary is inclusive and STOP freezes episode", () => {
	let s = createNavigation();
	for (let i = 0; i < 6; i++) s = navigationStep(s, "forward");
	assert.equal(navigationMetrics(s).ne, 3);
	assert.equal(navigationMetrics(s).sr, 0);
	s = navigationStep(s, "stop");
	assert.equal(navigationMetrics(s).sr, 1);
	assert.equal(navigationStep(s, "forward"), s);
});

test("折返只增加路长，不重复绘制同一条线段", () => {
	let state = createNavigation();
	for (let i = 0; i < 100; i++) {
		state = navigationStep(state, "forward");
		state = navigationStep(navigationStep(state, "left"), "left");
	}
	assert.equal(state.trail.length, 1);
	assert.equal(navigationMetrics(state).length, 150);
	assert.equal(navigationMetrics(state).ne, 12);
});
