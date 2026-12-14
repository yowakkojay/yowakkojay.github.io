export type NavPoint = { x: number; y: number };
export type NavAction = "forward" | "left" | "right" | "stop";
export type NavState = {
	position: NavPoint;
	heading: number;
	trail: [NavPoint, NavPoint][];
	steps: number;
	visited: boolean;
	stopped: boolean;
	blocked: boolean;
};
export const NAV_CELL_METRES = 1.5;
export const NAV_THRESHOLD = 3;
export const NAV_GOAL: NavPoint = { x: 9, y: 4 };
export const NAV_START: NavPoint = { x: 1, y: 4 };
const directions = [
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: -1, y: 0 },
	{ x: 0, y: -1 },
];
const doorwayRow = 4;
function room(x: number) {
	return x < 4 ? 0 : x < 9 ? 1 : 2;
}
export function navCanMove(a: NavPoint, b: NavPoint): boolean {
	if (b.x < 0 || b.x > 12 || b.y < 0 || b.y > 8 || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1)
		return false;
	return room(a.x) === room(b.x) || a.y === doorwayRow;
}

// 两扇门在同一行。跨房间只需先走到门所在的行，再走去目标，省去每次重新搜路。
export function navDistance(a: NavPoint, b: NavPoint = NAV_GOAL): number {
	const vertical =
		room(a.x) === room(b.x)
			? Math.abs(a.y - b.y)
			: Math.abs(a.y - doorwayRow) + Math.abs(b.y - doorwayRow);
	return (Math.abs(a.x - b.x) + vertical) * NAV_CELL_METRES;
}
export function createNavigation(): NavState {
	return {
		position: { ...NAV_START },
		heading: 0,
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
	if (action === "left" || action === "right")
		return {
			...state,
			heading: (state.heading + (action === "right" ? 1 : 3)) % 4,
			blocked: false,
		};
	const d = directions[state.heading];
	if (!d) return state;
	const next = { x: state.position.x + d.x, y: state.position.y + d.y };
	if (!navCanMove(state.position, next)) return { ...state, blocked: true };
	// 走过同一条线段时只增加路长，绘图用的轨迹大小始终受地图限制。
	const [start, end] =
		d.x + d.y > 0 ? ([state.position, next] as const) : ([next, state.position] as const);
	const drawn = state.trail.some(
		([a, b]) => a.x === start.x && a.y === start.y && b.x === end.x && b.y === end.y,
	);
	return {
		...state,
		position: next,
		steps: state.steps + 1,
		visited: state.visited || navDistance(next) <= NAV_THRESHOLD,
		trail: drawn ? state.trail : [...state.trail, [start, end]],
		blocked: false,
	};
}
export function navigationMetrics(state: NavState) {
	const ne = navDistance(state.position);
	const sr = state.stopped && ne <= NAV_THRESHOLD ? 1 : 0;
	const os = Number(state.visited);
	const length = state.steps * NAV_CELL_METRES;
	const shortest = navDistance(NAV_START);
	return { sr, os, ne, length, shortest, spl: (sr * shortest) / Math.max(length, shortest) };
}
export function navigationPreset(kind: "direct" | "pass" | "detour"): NavState {
	let s = createNavigation();
	const go = (action: NavAction, count = 1) => {
		for (let i = 0; i < count; i++) s = navigationStep(s, action);
	};
	go("forward", 4);
	if (kind === "detour") {
		go("left");
		go("forward", 3);
		go("right");
		go("forward", 2);
		go("right");
		go("forward", 3);
		go("left");
		go("forward", 2);
	} else go("forward", 4);
	if (kind === "pass") {
		go("forward", 3);
		go("left");
		go("forward", 3);
	}
	go("stop");
	return s;
}
