// 验收版数据来自 sixteeeenTang/DataStructureCourseDesign 的 24af0df。
// ID、介绍和距离保留两份 txt 的原值，坐标只用于排版。
interface TourMap {
	places: [name: string, description: string, x: number, y: number][];
	edges: [from: number, to: number, weight: number][];
}

export const tourMap: TourMap = {
	places: [
		["黄家湖", "风景宜人", 52, 126],
		["东湖", "风景也宜人", 210, 222],
		["黄鹤楼", "重修过几次，从远处看挺宏伟的", 52, 30],
		["华科", "与武大齐名", 210, 30],
		["武理工", "堪称984.5", 368, 222],
		["武科大", "我的母校", 210, 126],
		["武科带", "武科大学子对母校的别称", 368, 126],
	],
	edges: [
		[2, 0, 567],
		[3, 2, 800],
		[4, 1, 498],
		[5, 0, 456],
		[5, 1, 789],
		[5, 3, 77],
		[6, 5, 1],
	],
};

function byId<T>(items: T[], id: number) {
	const item = items[id];
	if (item === undefined) throw new RangeError(`景点编号 ${id} 不存在`);
	return item;
}

export function tourMatrix() {
	const rows: number[][] = tourMap.places.map((_, i) =>
		tourMap.places.map((_, j) => (i === j ? 0 : Number.POSITIVE_INFINITY)),
	);
	for (const [a, b, weight] of tourMap.edges) {
		byId(rows, a)[b] = weight;
		byId(rows, b)[a] = weight;
	}
	return rows;
}

// 与当年的 print_shortist_path 一样，从终点跑 Dijkstra，顺着前驱就能打印正向路线。
export function tourRoute(start: number, end: number) {
	const matrix = tourMatrix();
	const distance = byId(matrix, end).slice();
	const next = distance.map(() => end);
	const visited = new Set([end]);
	while (!visited.has(start)) {
		let nearest = -1;
		let best = Number.POSITIVE_INFINITY;
		for (const [i, d] of distance.entries()) {
			if (!visited.has(i) && d < best) {
				best = d;
				nearest = i;
			}
		}
		if (nearest === -1) throw new Error("景点之间没有通路");
		visited.add(nearest);
		for (const [i, weight] of byId(matrix, nearest).entries()) {
			if (best + weight < byId(distance, i)) {
				distance[i] = best + weight;
				next[i] = nearest;
			}
		}
	}
	const path = [start];
	let current = start;
	while (current !== end) {
		current = byId(next, current);
		path.push(current);
	}
	return {
		path,
		distance: byId(distance, start),
		directions: path.map((id) => byId(tourMap.places, id)[0]).join(" → "),
	};
}
