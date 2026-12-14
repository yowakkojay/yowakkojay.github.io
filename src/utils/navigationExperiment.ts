export const COLS = 14;
export const ROWS = 10;
export const NAV_CELL_METRES = 1.5;
export const NAV_THRESHOLD = 3;
const thresholdSteps = NAV_THRESHOLD / NAV_CELL_METRES;
const size = COLS * ROWS;
const roomNames = ["客厅", "厨房", "卧室", "书房", "餐厅", "茶室", "玄关", "琴房"];
export const headings = ["右", "下", "左", "上"] as const;
export type NavAction = "forward" | "left" | "right" | "stop";
export type NavPreset = "direct" | "pass" | "detour";
type Room = { x: number; y: number; width: number; height: number; name: string };
type Floor = { rooms: Room[]; owners: number[]; exits: number[][] };
export type NavTask = Floor & {
	start: number;
	goal: number;
	heading: number;
	distances: Int16Array;
	instruction: string;
	route: number[];
};
export type NavState = {
	task: NavTask;
	position: number;
	heading: number;
	trail: [number, number][];
	steps: number;
	visited: boolean;
	stopped: boolean;
	blocked: boolean;
};
export const col = (cell: number) => cell % COLS;
export const row = (cell: number) => Math.floor(cell / COLS);

type Random = () => number;
function at<T>(items: ArrayLike<T>, index: number): T {
	const value = items[index];
	if (value === undefined) throw new RangeError(`Invalid navigation index ${index}`);
	return value;
}
function shuffle<T>(values: T[], random: Random) {
	for (let i = values.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[values[i], values[j]] = [at(values, j), at(values, i)];
	}
	return values;
}

// 每排切成两到三间。门只开在相邻房间的共用墙上，避免隔着墙斜穿。
function partition(random: Random): Room[] {
	const rooms: Room[] = [];
	const names = shuffle([...roomNames], random);
	const split = 4 + Math.floor(random() * 3);
	for (const [y, height] of [
		[0, split],
		[split, ROWS - split],
	] as const) {
		const cuts =
			random() < 0.52
				? [5 + Math.floor(random() * 5), COLS]
				: [4 + Math.floor(random() * 2), 9 + Math.floor(random() * 2), COLS];
		let x = 0;
		for (const end of cuts) {
			rooms.push({ x, y, width: end - x, height, name: at(names, rooms.length) });
			x = end;
		}
	}
	return rooms;
}

function connect(rooms: Room[], random: Random): Floor {
	const owners = Array<number>(size);
	rooms.forEach((r, i) => {
		for (let y = r.y; y < r.y + r.height; y++) {
			owners.fill(i, y * COLS + r.x, y * COLS + r.x + r.width);
		}
	});
	// 四个方向从右开始按顺时针排列。-1 表示墙，绘图和碰撞均读这一张表。
	const exits = Array.from({ length: size }, () => [-1, -1, -1, -1]);
	const open = (a: number, b: number) => {
		const direction = b === a + 1 ? 0 : 1;
		at(exits, a)[direction] = b;
		at(exits, b)[direction + 2] = a;
	};
	const walls = new Map<number, [number, number][]>();
	for (let a = 0; a < size; a++) {
		for (const b of [a + 1, a + COLS]) {
			if (b >= size || (b === a + 1 && col(b) === 0)) continue;
			const first = at(owners, a);
			const second = at(owners, b);
			if (first === second) {
				open(a, b);
				continue;
			}
			const key = first * rooms.length + second;
			const wall: [number, number][] = walls.get(key) ?? [];
			wall.push([a, b]);
			walls.set(key, wall);
		}
	}
	// 随机生成树让所有房间连通，同时保证指令里提到的中间房间必经。
	const regions = rooms.map((_, i) => i);
	for (const wall of shuffle([...walls.values()], random)) {
		if (wall.length < 3) continue;
		const [a, b] = at(wall, 1 + Math.floor(random() * (wall.length - 2)));
		const from = at(regions, at(owners, a));
		const to = at(regions, at(owners, b));
		if (from === to) continue;
		open(a, b);
		for (let i = 0; i < regions.length; i++) if (regions[i] === to) regions[i] = from;
	}
	return { rooms, owners, exits };
}

// 选定目标后从终点反向搜索，整局复用同一份可通行距离。
export function distanceField(floor: Floor, origin: number) {
	const distances = new Int16Array(size).fill(-1);
	distances[origin] = 0;
	const queue = [origin];
	for (const cell of queue) {
		for (const next of at(floor.exits, cell)) {
			if (next === -1 || distances[next] !== -1) continue;
			distances[next] = at(distances, cell) + 1;
			queue.push(next);
		}
	}
	return distances;
}

function routeTo(floor: Floor, start: number, distances: Int16Array) {
	const path = [start];
	let cell = start;
	let heading = 0;
	while (at(distances, cell) > 0) {
		const exits = at(floor.exits, cell);
		const closer = (n: number) => n >= 0 && distances[n] === at(distances, cell) - 1;
		if (!closer(at(exits, heading))) heading = exits.findIndex(closer);
		cell = at(exits, heading);
		path.push(cell);
	}
	return path;
}

// 从所有能得分的格子沿四个方向反向延伸两次，排除直走或只拐一次就能成功的起点。
function easyStarts(floor: Floor, distances: Int16Array) {
	let cells = new Set(
		floor.owners.map((_, i) => i).filter((i) => at(distances, i) <= thresholdSteps),
	);
	for (let turn = 0; turn < 2; turn++) {
		const expanded = new Set(cells);
		for (const cell of cells) {
			for (let h = 0; h < 4; h++) {
				let n = at(at(floor.exits, cell), h);
				while (n >= 0) {
					expanded.add(n);
					n = at(at(floor.exits, n), h);
				}
			}
		}
		cells = expanded;
	}
	return cells;
}

function makeTask(floor: Floor, goal: number, distances: Int16Array, start: number): NavTask {
	const route = routeTo(floor, start, distances);
	const rooms = [...new Set(route.map((cell) => at(floor.owners, cell)))].map(
		(i) => at(floor.rooms, i).name,
	);
	const heading = at(floor.exits, start).indexOf(at(route, 1));
	const via = rooms.slice(1, -1).join("、");
	const instruction =
		rooms.length === 3
			? `从${rooms[0]}出发，穿过${via}，在${rooms.at(-1)}的圆毯上停下。`
			: `走出${rooms[0]}，先过${rooms[1]}，再穿过${rooms[2]}，走到${rooms[3]}的圆毯上停下。`;
	return { ...floor, start, goal, distances, heading, instruction, route };
}

export function generateTask(previous?: NavTask, random: Random = Math.random): NavTask {
	// 连续抽不到合适路线时，最后一轮使用已验证的分区顺序，仍走同一套可达性检查。
	const fallback = previous?.rooms[0]?.height === 4 ? 0.99 : 0;
	for (let attempt = 0; attempt <= 8; attempt++) {
		const draw = attempt === 8 ? () => fallback : random;
		const rooms = partition(draw);
		if (
			previous &&
			rooms.every(
				(room, i) =>
					room.width === previous.rooms[i]?.width && room.height === previous.rooms[i]?.height,
			)
		)
			continue;
		const floor = connect(rooms, draw);
		const { owners } = floor;
		const candidates = shuffle(
			owners
				.map((_, i) => i)
				.filter((i) => {
					const r = at(rooms, at(owners, i));
					return (
						col(i) > r.x &&
						col(i) < r.x + r.width - 1 &&
						row(i) > r.y &&
						row(i) < r.y + r.height - 1
					);
				}),
			draw,
		);
		for (const goal of candidates.slice(0, 8)) {
			const destination = at(rooms, at(owners, goal));
			if (
				previous &&
				destination.name === at(previous.rooms, at(previous.owners, previous.goal)).name
			) {
				destination.name =
					roomNames.find((name) => rooms.every((room) => room.name !== name)) ?? destination.name;
			}
			const distances = distanceField(floor, goal);
			if (distances.some((d, i) => d < 0 || (d <= thresholdSteps && owners[i] !== owners[goal])))
				continue;
			const easy = easyStarts(floor, distances);
			for (const start of candidates) {
				if (easy.has(start) || at(distances, start) < 8 || at(distances, start) > 19) continue;
				const task = makeTask(floor, goal, distances, start);
				const count = new Set(task.route.map((cell) => owners[cell])).size;
				if (count >= 3 && count <= 4) return task;
			}
		}
	}
	throw new Error("No valid navigation task");
}

export function createNavigation(task: NavTask): NavState {
	return {
		task,
		position: task.start,
		heading: task.heading,
		trail: [],
		steps: 0,
		visited: false,
		stopped: false,
		blocked: false,
	};
}

export function navigationStep(state: NavState, action: NavAction): NavState {
	if (state.stopped) return state;
	if (action === "stop") return { ...state, stopped: true, blocked: false };
	if (action === "left" || action === "right") {
		return {
			...state,
			heading: (state.heading + (action === "right" ? 1 : 3)) % 4,
			blocked: false,
		};
	}
	const a = state.position;
	const b = at(at(state.task.exits, a), state.heading);
	if (b < 0) return { ...state, blocked: true };
	const segment: [number, number] = a < b ? [a, b] : [b, a];
	const drawn = state.trail.some(([x, y]) => x === segment[0] && y === segment[1]);
	return {
		...state,
		position: b,
		steps: state.steps + 1,
		blocked: false,
		visited: state.visited || at(state.task.distances, b) <= thresholdSteps,
		trail: drawn ? state.trail : [...state.trail, segment],
	};
}

export function navigationMetrics(state: NavState) {
	const ne = at(state.task.distances, state.position) * NAV_CELL_METRES;
	const sr = state.stopped && ne <= NAV_THRESHOLD ? 1 : 0;
	const os = Number(state.visited);
	const length = state.steps * NAV_CELL_METRES;
	const shortest = at(state.task.distances, state.task.start) * NAV_CELL_METRES;
	return { sr, os, ne, length, shortest, spl: (sr * shortest) / Math.max(length, shortest) };
}

export function navigationPreset(task: NavTask, kind: NavPreset): NavState {
	const path = [...task.route];
	if (kind === "pass") {
		const beyond = task.distances.indexOf(4);
		path.push(...routeTo(task, beyond, task.distances).reverse().slice(1));
	}
	if (kind === "detour") {
		const fromStart = distanceField(task, task.start);
		const extra = (cell: number) =>
			at(fromStart, cell) + at(task.distances, cell) - (path.length - 1);
		// 优先多走四格。绕行点若有多个，优先走还没到目标的那一侧。
		let via = task.distances.findIndex((_, i) => extra(i) === 4 && at(fromStart, i) < path.length);
		if (via < 0) via = task.distances.findIndex((_, i) => extra(i) > 0);
		path.splice(
			0,
			path.length,
			...routeTo(task, via, fromStart).reverse(),
			...routeTo(task, via, task.distances).slice(1),
		);
	}
	let state = createNavigation(task);
	for (const cell of path.slice(1)) {
		const heading = at(task.exits, state.position).indexOf(cell);
		state = navigationStep({ ...state, heading }, "forward");
	}
	return navigationStep(state, "stop");
}
