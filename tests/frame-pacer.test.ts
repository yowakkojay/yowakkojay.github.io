import assert from "node:assert/strict";
import { test } from "node:test";
import { createFramePacer, type FramePacer } from "../src/utils/framePacer.ts";

// 喂给节流器一串帧间隔（ms），返回每一帧是否出画
function run(pacer: FramePacer, gaps: readonly number[]) {
	const marks: boolean[] = [];
	let now = 5000;
	for (const gap of gaps) {
		now += gap;
		marks.push(pacer.tick(now));
	}
	return marks;
}

const steady = (hz: number, seconds: number) =>
	Array.from({ length: Math.round(hz * seconds) }, () => 1000 / hz);

// 出画帧之间各隔了几个动画帧（去重）；节奏均匀时只有一种。
// 序列多半是从中途切出来的，头一个间隔不完整，不算
const stridesOf = (marks: readonly boolean[]) => {
	const gaps: number[] = [];
	let gap = 0;
	for (const drawn of marks) {
		gap++;
		if (drawn) {
			gaps.push(gap);
			gap = 0;
		}
	}
	return [...new Set(gaps.slice(1))];
};

// 每 4 个间隔丢一帧：60Hz 的屏上出现 33ms 的间隔
const withDrops = (hz: number, seconds: number) =>
	steady(hz, seconds).map((gap, n) => (n % 4 === 3 ? gap * 2 : gap));

test("60Hz：逐帧出画", () => {
	const marks = run(createFramePacer(), steady(60, 8));
	assert.equal(marks.filter(Boolean).length, marks.length);
});

test("高于 90Hz 的屏按刷新率隔帧（约 53–72 帧/秒），90Hz 及以内逐帧；节奏均匀", () => {
	const cases: [number, number, number][] = [
		// 刷新率，出帧率下限，上限
		[75, 73, 75], // 逐帧
		[90, 88, 90], // 逐帧
		[120, 58, 62], // 隔帧
		[144, 70, 74], // 隔帧
		[160, 51, 55], // 每 3 帧
		[165, 53, 57], // 每 3 帧
		[240, 58, 62], // 每 4 帧
	];
	for (const [hz, min, max] of cases) {
		const marks = run(createFramePacer(), steady(hz, 8));
		// 头 1 秒还在估刷新率，不计
		const settled = marks.slice(Math.round(hz * 1.5));
		const fps = settled.filter(Boolean).length / (settled.length / hz);
		assert.ok(fps >= min && fps <= max, `${hz}Hz → ${fps.toFixed(1)} 帧/秒`);
		assert.equal(stridesOf(settled).length, 1, `${hz}Hz 节奏不均匀：${stridesOf(settled)}`);
	}
});

test("帧间隔带抖动时，隔帧数也不会来回跳", () => {
	for (const [hz, stride] of [
		[90, 1],
		[120, 2],
		[144, 2],
		[160, 3],
	] as const) {
		// 伪随机 ±3% 抖动
		const gaps = Array.from(
			{ length: hz * 8 },
			(_, n) => (1000 / hz) * (1 + 0.03 * (((n * 7919) % 31) / 15 - 1)),
		);
		const marks = run(createFramePacer(), gaps).slice(hz * 2);
		assert.equal(stridesOf(marks).join(), String(stride), `${hz}Hz`);
	}
});

test("时间戳成簇时（不限帧的 headless），出帧率也被压在 110 帧/秒以内", () => {
	// 每 20ms 一簇（每秒 50 簇）：歇 10ms，然后 49 个回调挤在 10ms 里——每秒 2500 个动画帧
	const gaps: number[] = [];
	for (let burst = 0; burst < 250; burst++) {
		gaps.push(10);
		for (let n = 0; n < 49; n++) gaps.push(0.2);
	}
	const marks = run(createFramePacer(), gaps);
	assert.equal(marks.length, 12500);
	// 第 2 秒起（刷新率已估出）每秒出画数
	for (let second = 2; second < 5; second++) {
		const drawn = marks.slice(second * 2500, (second + 1) * 2500).filter(Boolean).length;
		assert.ok(drawn >= 50 && drawn <= 110, `第 ${second} 秒出画 ${drawn} 次`);
	}
});

test("丢帧、切回标签页后的长间隔、成簇的快帧，都不会让它多隔帧", () => {
	// 丢帧：四分之一的间隔翻倍，20% 分位仍是 16.7ms
	const dropped = run(createFramePacer(), withDrops(60, 8));
	assert.equal(dropped.slice(120).filter(Boolean).length, dropped.length - 120);

	// 中间切走 5 秒再回来
	const away = run(createFramePacer(), [...steady(60, 3), 5000, ...steady(60, 3)]);
	assert.equal(away.slice(180).filter(Boolean).length, away.length - 180);

	// 三个间隔只有 1ms 的快帧（像是切回来时补发的一簇）
	const burst = [...steady(60, 3), 1, 1, 1, ...steady(60, 3)];
	const bursty = run(createFramePacer(), burst);
	assert.equal(stridesOf(bursty.slice(180)).join(), "1");

	// 慢机器：三分之一的间隔是两倍长
	const slow = steady(60, 8).map((gap, n) => (n % 3 === 0 ? gap * 2 : gap));
	const lagging = run(createFramePacer(), slow);
	assert.equal(lagging.slice(120).filter(Boolean).length, lagging.length - 120);
});

test("可变刷新率：从 120Hz 回到 60Hz 后，1 秒内恢复逐帧", () => {
	const marks = run(createFramePacer(), [...steady(120, 4), ...steady(60, 4)]);
	assert.equal(stridesOf(marks.slice(240, 480)).join(), "2"); // 120Hz 期间隔帧
	assert.equal(stridesOf(marks.slice(480 + 120)).join(), "1"); // 回到 60Hz
});

test("帧间隔没有固定节奏时也不隔帧", () => {
	const gaps = Array.from({ length: 600 }, (_, n) => 10 + ((n * 7919) % 12)); // 10–21ms 伪随机
	const marks = run(createFramePacer(), gaps);
	assert.equal(marks.filter(Boolean).length, marks.length);
});
