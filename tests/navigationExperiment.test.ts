import assert from "node:assert/strict";
import test from "node:test";
import {
	COLS,
	createNavigation,
	generateTask,
	NAV_CELL_METRES,
	NAV_THRESHOLD,
	type NavState,
	type NavTask,
	navigationMetrics,
	navigationPreset,
	navigationStep,
	ROWS,
} from "../src/utils/navigationExperiment.ts";

function at<T>(items: ArrayLike<T>, index: number): T {
	const value = items[index];
	assert.notEqual(value, undefined);
	return value as T;
}
function seeded(seed: number) {
	let value = seed;
	return () => {
		value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
		return value / 2 ** 32;
	};
}
function walk(state: NavState, path: number[]) {
	let current = state;
	for (const next of path) {
		const heading = at(current.task.exits, current.position).indexOf(next);
		assert.ok(heading >= 0, "path must use an open exit");
		current = navigationStep({ ...current, heading }, "forward");
	}
	return current;
}
function assertTask(task: NavTask) {
	assert.equal(task.owners.length, COLS * ROWS);
	assert.equal(task.exits.length, COLS * ROWS);
	assert.ok(task.rooms.length >= 4 && task.rooms.length <= 6);
	const reached = new Set([task.start]);
	const queue = [task.start];
	for (const cell of queue) {
		const room = at(task.rooms, at(task.owners, cell));
		const x = cell % COLS;
		const y = Math.floor(cell / COLS);
		assert.ok(x >= room.x && x < room.x + room.width);
		assert.ok(y >= room.y && y < room.y + room.height);
		at(task.exits, cell).forEach((next, heading) => {
			if (next < 0) return;
			assert.equal(at(at(task.exits, next), (heading + 2) % 4), cell);
			assert.equal(Math.abs((next % COLS) - x) + Math.abs(Math.floor(next / COLS) - y), 1);
			if (!reached.has(next)) {
				reached.add(next);
				queue.push(next);
			}
		});
	}
	assert.equal(reached.size, COLS * ROWS, "every cell and room is reachable");
	assert.equal(task.route[0], task.start);
	assert.equal(task.route.at(-1), task.goal);
	assert.equal(task.route.length - 1, at(task.distances, task.start));
	let previousRoom = -1;
	const rooms: string[] = [];
	task.route.forEach((cell, i) => {
		assert.equal(at(task.distances, cell), task.route.length - i - 1);
		if (i > 0) assert.ok(at(task.exits, at(task.route, i - 1)).includes(cell));
		const owner = at(task.owners, cell);
		if (owner !== previousRoom) rooms.push(at(task.rooms, owner).name);
		previousRoom = owner;
	});
	assert.ok(rooms.length >= 3 && rooms.length <= 4);
	assert.equal(new Set(rooms).size, rooms.length);
	// 核对实际的房间顺序，不依赖某一种句式。
	const named = task.rooms.filter((r) => task.instruction.includes(r.name)).map((r) => r.name);
	named.sort((a, b) => task.instruction.indexOf(a) - task.instruction.indexOf(b));
	assert.deepEqual(named, rooms);
	task.distances.forEach((d, cell) => {
		if (d * NAV_CELL_METRES <= NAV_THRESHOLD)
			assert.equal(task.owners[cell], task.owners[task.goal]);
	});
	// Independently enumerate every straight first leg and every possible single turn.
	for (let first = 0; first < 4; first++) {
		let corner = task.start;
		while (corner >= 0) {
			assert.ok(at(task.distances, corner) * NAV_CELL_METRES > NAV_THRESHOLD);
			for (const turn of [1, 3]) {
				const second = (first + turn) % 4;
				let cell = at(at(task.exits, corner), second);
				while (cell >= 0) {
					assert.ok(at(task.distances, cell) * NAV_CELL_METRES > NAV_THRESHOLD);
					cell = at(at(task.exits, cell), second);
				}
			}
			corner = at(at(task.exits, corner), first);
		}
	}
}

test("seeded and extreme random streams keep successive tasks varied and navigable", () => {
	const alternating = (() => {
		let n = 0;
		return () => (n++ % 2 ? 0.999999999 : 0);
	})();
	for (const random of [seeded(1), seeded(98765), () => 0, () => 0.999999999, alternating]) {
		let previous: NavTask | undefined;
		for (let round = 0; round < 12; round++) {
			const task = generateTask(previous, random);
			assertTask(task);
			if (previous) {
				assert.notDeepEqual(
					task.rooms.map((r) => [r.width, r.height]),
					previous.rooms.map((r) => [r.width, r.height]),
				);
				assert.notEqual(task.instruction, previous.instruction);
			}
			previous = task;
		}
	}
	assert.deepEqual(generateTask(undefined, seeded(42)), generateTask(undefined, seeded(42)));
});

test("door crossings count once; turns and wall collisions add no distance", () => {
	const task = generateTask(undefined, seeded(7));
	const crossing = task.route.findIndex(
		(cell, i) => i > 0 && task.owners[cell] !== task.owners[at(task.route, i - 1)],
	);
	assert.ok(crossing > 0);
	const before = walk(createNavigation(task), task.route.slice(1, crossing));
	const after = walk(before, [at(task.route, crossing)]);
	assert.equal(after.steps, before.steps + 1);
	assert.equal(navigationMetrics(after).length - navigationMetrics(before).length, NAV_CELL_METRES);
	let state = createNavigation(task);
	for (let i = 0; i < COLS * ROWS; i++) {
		const next = navigationStep(state, "forward");
		if (next.blocked) {
			assert.equal(next.position, state.position);
			assert.equal(next.steps, state.steps);
			assert.deepEqual(next.trail, state.trail);
			const turned = navigationStep(next, "right");
			assert.equal(turned.steps, next.steps);
			assert.equal(turned.blocked, false);
			assert.equal(turned.heading, (next.heading + 1) % 4);
			assert.equal(navigationStep(turned, "left").heading, next.heading);
			return;
		}
		state = next;
	}
	assert.fail("straight walking must eventually hit a wall");
});

test("three metre boundary, stopping, and retracing preserve metric semantics", () => {
	const task = generateTask(undefined, seeded(13));
	const outside = walk(createNavigation(task), task.route.slice(1, -3));
	assert.equal(navigationMetrics(outside).ne, 4.5);
	assert.equal(navigationMetrics(navigationStep(outside, "stop")).sr, 0);
	const boundary = walk(outside, [at(task.route, task.route.length - 3)]);
	assert.equal(navigationMetrics(boundary).ne, NAV_THRESHOLD);
	assert.equal(navigationMetrics(boundary).sr, 0);
	assert.equal(navigationMetrics(boundary).os, 1);
	const stopped = navigationStep(boundary, "stop");
	assert.equal(navigationMetrics(stopped).sr, 1);
	for (const action of ["forward", "left", "right", "stop"] as const)
		assert.equal(navigationStep(stopped, action), stopped);
	let retraced = boundary;
	for (let i = 0; i < 20; i++) retraced = walk(retraced, [outside.position, boundary.position]);
	assert.deepEqual(retraced.trail, boundary.trail);
	assert.equal(retraced.steps, boundary.steps + 40);
	const back = walk(retraced, [outside.position]);
	assert.equal(navigationMetrics(back).os, 1);
	assert.equal(navigationMetrics(navigationStep(back, "stop")).sr, 0);
});

test("shortest, passing and detour presets show distinct scores across generated maps", () => {
	const random = seeded(83);
	for (let i = 0; i < 20; i++) {
		const task = generateTask(undefined, random);
		const direct = navigationMetrics(navigationPreset(task, "direct"));
		const pass = navigationMetrics(navigationPreset(task, "pass"));
		const detour = navigationMetrics(navigationPreset(task, "detour"));
		assert.equal(direct.ne, 0);
		assert.equal(direct.sr, 1);
		assert.equal(direct.os, 1);
		assert.equal(direct.spl, 1);
		assert.equal(direct.length, direct.shortest);
		assert.equal(pass.os, 1);
		assert.equal(pass.sr, 0);
		assert.equal(pass.spl, 0);
		assert.equal(pass.ne, 6);
		assert.equal(detour.ne, 0);
		assert.equal(detour.sr, 1);
		assert.equal(detour.length, direct.length + 6);
		assert.ok(detour.spl > 0 && detour.spl < direct.spl);
	}
});
