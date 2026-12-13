import assert from "node:assert/strict";
import test from "node:test";
import {
	sampleBrightness,
	sampleSize,
	sampleWidth,
	scanLine,
	steering,
} from "../src/utils/lineTracking.ts";

function road() {
	const pixels = new Uint8Array(sampleSize).fill(225);
	for (let y = 30; y < 55; y++) pixels.fill(72, y * sampleWidth + 8, y * sampleWidth + 108);
	return pixels;
}

test("巡线优先看画面上沿，未命中再找弯道", () => {
	const pixels = road();
	const turn = scanLine(pixels, 80, null);
	assert.equal(turn.area.top, 10);
	assert.equal(steering(turn.line, 50, 1.5)?.direction, "向左转");
	for (let y = 0; y < 10; y++) pixels.fill(50, y * sampleWidth + 80, y * sampleWidth + 112);
	const straight = scanLine(pixels, 80, null);
	assert.equal(straight.area.top, 0);
	assert.equal(steering(straight.line, 50, 1.5)?.direction, "直行");
	assert.deepEqual(scanLine(pixels, 80, 30).line, turn.line);
});

test("巡线阈值、取样范围和丢线处理", () => {
	const pixels = road();
	assert.equal(scanLine(pixels, 71, null).line, null);
	assert.equal(scanLine(pixels, 255, null).line, null);
	assert.equal(scanLine(pixels, 80, 100).line, null);
	assert.equal(steering(null, 50, 1), null);
	pixels[4] = 0;
	assert.equal(scanLine(pixels, 80, 0).line, null);
	assert.equal(sampleBrightness(new Uint8ClampedArray([17, 166, 166, 255]))[0], 17);
});

test("基准线和增益影响转向，输出保持在 ±1 以内", () => {
	const center = { start: 80, end: 112 };
	assert.equal(steering(center, 40, 1)?.direction, "向右转");
	assert.equal(steering(center, 60, 1)?.direction, "向左转");
	assert.equal(steering(center, 60, 0)?.output, 0);
	assert.equal(steering({ start: 0, end: 10 }, 70, 2.5)?.output, -1);
});
