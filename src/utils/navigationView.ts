import { COLS, type NavState, ROWS } from "./navigationExperiment";

type Point = { x: number; y: number };
type Hit = {
	depth: number;
	offset: number;
	door: boolean;
	side: boolean;
	key: string;
	name: string;
	room: number;
};
const W = 840;
const H = 600;
const F = 414;
const HORIZON = 252;
const EYE = 1.05;
const HEIGHT = 2.5;
const directions = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1],
] as const;

/** A single, dependency-free frame. All opaque edges come from the collision table. */
export function drawNavigationView(canvas: HTMLCanvasElement, state: NavState): string {
	if (canvas.width !== W) canvas.width = W;
	if (canvas.height !== H) canvas.height = H;
	const ctx = canvas.getContext("2d");
	if (!ctx) return "";
	const { task } = state;
	const wallPaint = ["#54837948", "#83684d45", "#8189534a", "#476c9244", "#9c655e3a", "#7870a33d"];
	const forward = directions[state.heading] ?? directions[0];
	const right = directions[(state.heading + 1) % 4] ?? directions[1];
	const px = (state.position % COLS) + 0.5;
	const py = Math.floor(state.position / COLS) + 0.5;
	const project = (x: number, y: number, height = 0): Point | undefined => {
		const dx = x - px;
		const dy = y - py;
		const depth = dx * forward[0] + dy * forward[1];
		if (depth < 0.025) return undefined;
		return {
			x: W / 2 + (F * (dx * right[0] + dy * right[1])) / depth,
			y: HORIZON + (F * (EYE - height)) / depth,
		};
	};
	const polygon = (points: Point[], fill: string, stroke?: string) => {
		const first = points[0];
		if (!first) return;
		ctx.beginPath();
		ctx.moveTo(first.x, first.y);
		for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
		ctx.closePath();
		ctx.fillStyle = fill;
		ctx.fill();
		if (stroke) {
			ctx.strokeStyle = stroke;
			ctx.stroke();
		}
	};
	const ceiling = ctx.createLinearGradient(0, 0, 0, HORIZON);
	ceiling.addColorStop(0, "#ede8dc");
	ceiling.addColorStop(1, "#d9ded4");
	ctx.fillStyle = ceiling;
	ctx.fillRect(0, 0, W, H);
	const floor = ctx.createLinearGradient(0, HORIZON, 0, H);
	floor.addColorStop(0, "#b9bca9");
	floor.addColorStop(1, "#e9d9bc");
	ctx.fillStyle = floor;
	ctx.fillRect(0, HORIZON, W, H - HORIZON);
	// Clip each floor tile against the near plane before perspective projection.
	for (let y = 0; y < ROWS; y++)
		for (let x = 0; x < COLS; x++) {
			let corners = [
				{ x, y },
				{ x: x + 1, y },
				{ x: x + 1, y: y + 1 },
				{ x, y: y + 1 },
			];
			const depth = (p: Point) => (p.x - px) * forward[0] + (p.y - py) * forward[1];
			const clipped: Point[] = [];
			for (let i = 0; i < corners.length; i++) {
				const a = corners[i];
				const b = corners[(i + 1) % corners.length];
				if (!a || !b) continue;
				const da = depth(a);
				const db = depth(b);
				if (da >= 0.03) clipped.push(a);
				if (da >= 0.03 !== db >= 0.03) {
					const t = (0.03 - da) / (db - da);
					clipped.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
				}
			}
			corners = clipped;
			const points = corners.map((p) => project(p.x, p.y)).filter((p): p is Point => Boolean(p));
			polygon(points, (x + y) % 2 ? "#cfbb9630" : "#fff8e51a", "#7a8b7833");
		}
	const gx = (task.goal % COLS) + 0.5;
	const gy = Math.floor(task.goal / COLS) + 0.5;
	const rug = (radius: number, fill: string, stroke?: string) => {
		const points: Point[] = [];
		for (let i = 0; i < 64; i++) {
			const angle = (i / 64) * Math.PI * 2;
			const p = project(gx + Math.cos(angle) * radius, gy + Math.sin(angle) * radius, 0.008);
			if (!p) return;
			points.push(p);
		}
		polygon(points, fill, stroke);
	};
	rug(0.44, "#bd6147", "#f2d5a7");
	rug(0.34, "#d48158", "#efd0a2");
	rug(0.1, "#efd0a2");
	const strips = 420;
	// 复用画面射线绘制地图上的朝向扇形，坐标以玩家为原点、向右为正前方。
	let sight = "0,0";
	const labels = new Map<
		string,
		{ start: number; end: number; depth: number; name: string; columns: number[] }
	>();
	for (let column = 0; column < strips; column++) {
		const screen = ((column + 0.5) * W) / strips;
		const u = (screen - W / 2) / F;
		const dx = forward[0] + right[0] * u;
		const dy = forward[1] + right[1] * u;
		let x = Math.floor(px);
		let y = Math.floor(py);
		const sx = dx >= 0 ? 1 : -1;
		const sy = dy >= 0 ? 1 : -1;
		const deltaX = dx === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / dx);
		const deltaY = dy === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / dy);
		let tx = dx === 0 ? Number.POSITIVE_INFINITY : (dx > 0 ? x + 1 - px : px - x) / Math.abs(dx);
		let ty = dy === 0 ? Number.POSITIVE_INFINITY : (dy > 0 ? y + 1 - py : py - y) / Math.abs(dy);
		const hits: Hit[] = [];
		for (let step = 0; step < COLS + ROWS + 4; step++) {
			const vertical = tx < ty;
			const distance = vertical ? tx : ty;
			const heading = vertical ? (sx > 0 ? 0 : 2) : sy > 0 ? 1 : 3;
			const cell = y * COLS + x;
			const next = task.exits[cell]?.[heading] ?? -1;
			const coordinate = vertical ? py + distance * dy : px + distance * dx;
			const offset = coordinate - Math.floor(coordinate);
			const door = next >= 0 && task.owners[cell] !== task.owners[next];
			if (next < 0 || door) {
				const owner = task.owners[next];
				hits.push({
					depth: distance,
					room: task.owners[cell] ?? 0,
					offset,
					door,
					side: vertical !== (forward[0] !== 0),
					key: `${Math.min(cell, next)}:${Math.max(cell, next)}`,
					name: owner === undefined ? "" : (task.rooms[owner]?.name ?? ""),
				});
			}
			if (next < 0 || (door && (offset < 0.07 || offset > 0.93))) {
				if (column % 7 === 0 || column === strips - 1) {
					const depth = Math.min(distance, 3 / Math.hypot(1, u));
					sight += ` ${depth.toFixed(3)},${(u * depth).toFixed(3)}`;
				}
				break;
			}
			if (vertical) {
				x += sx;
				tx += deltaX;
			} else {
				y += sy;
				ty += deltaY;
			}
		}
		const left = (column * W) / strips;
		for (const hit of hits.reverse()) {
			const top = HORIZON + (F * (EYE - HEIGHT)) / hit.depth;
			const bottom = HORIZON + (F * EYE) / hit.depth;
			const shade = Math.max(0, 1 - hit.depth / 24);
			const jamb = hit.door && (hit.offset < 0.07 || hit.offset > 0.93);
			const band = (height: number) => HORIZON + (F * (EYE - height)) / hit.depth;
			ctx.fillStyle = hit.door
				? `hsl(170 22% ${32 + shade * 13}%)`
				: `hsl(43 24% ${66 + shade * (hit.side ? 13 : 21)}%)`;
			ctx.fillRect(left, top, 2.2, (hit.door && !jamb ? band(1.86) : bottom) - top);
			if (!hit.door) {
				// 不同房间用不同色的护墙板，贴近墙时仍能看出朝向变化。
				ctx.fillStyle = wallPaint[hit.room] ?? "#54837948";
				ctx.fillRect(left, band(0.94), 2.2, bottom - band(0.94));
				ctx.fillStyle = "#59524240";
				ctx.fillRect(left, band(0.96), 2.2, Math.max(1, band(0.94) - band(0.96)));
				if (hit.offset < 0.013 || (hit.offset > 0.49 && hit.offset < 0.505))
					ctx.fillRect(left, band(0.94), 2.2, bottom - band(0.94));
				ctx.fillStyle = "#607e7355";
				ctx.fillRect(left, band(0.12), 2.2, bottom - band(0.12));
				ctx.fillStyle = "#fff9e43b";
				ctx.fillRect(left, band(1.25), 2.2, Math.max(1, (F * 0.015) / hit.depth));
			} else if (!jamb && !hit.side) {
				const existing = labels.get(hit.key);
				if (existing) {
					existing.columns.push(left);
					existing.start = Math.min(existing.start, left);
					existing.end = Math.max(existing.end, left + 2);
				} else
					labels.set(hit.key, {
						start: left,
						end: left + 2,
						depth: hit.depth,
						name: hit.name,
						columns: [left],
					});
			}
		}
	}
	for (const label of labels.values()) {
		const width = label.end - label.start;
		if (width < 55) continue;
		const font = Math.min(37, Math.max(29, 146 / label.depth), (width - 10) / 2);
		// 门楣靠近时会超出视野，把此时仍可见的门牌固定到开口顶部。
		const center = (label.start + label.end) / 2;
		const top = Math.max(38, HORIZON + (F * (EYE - 2.12)) / label.depth);
		ctx.save();
		ctx.beginPath();
		for (const left of label.columns) ctx.rect(left, 0, 2.2, H);
		ctx.clip();
		ctx.font = `600 ${font}px system-ui, sans-serif`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillStyle = "#25584e";
		ctx.fillRect(center - 1.34 * font, top - 0.78 * font, 2.68 * font, 1.56 * font);
		ctx.fillStyle = "#fff6dc";
		ctx.fillText(label.name, center, top, width - 10);
		ctx.restore();
	}
	const vignette = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, 550);
	vignette.addColorStop(0, "#273e3300");
	vignette.addColorStop(1, "#273e3320");
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, W, H);
	return sight;
}
