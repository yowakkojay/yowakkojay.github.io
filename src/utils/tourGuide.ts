// sixteeeenTang/DataStructureCourseDesign，63e8f3d 和 24af0df。
// 景点顺序、介绍和道路来自两版 txt，坐标只用于排版。
export interface TourMap {
	month: string;
	places: [name: string, description: string, x: number, y: number][];
	edges: [from: number, to: number, weight: number][];
}

export const tourMaps: [TourMap, TourMap] = [
	{
		month: "3 月",
		places: [
			["武科大", "我的本科学校", 210, 126],
			["华科", "实力很强", 210, 30],
			["武大", "实力很强", 52, 30],
			["武理工", "堪称984.5", 52, 222],
			["北大", "中国顶尖", 52, 126],
			["清华", "中国顶尖", 210, 222],
			["南开", "前身与北大清华共同组成国立西南联合大学", 368, 30],
			["武科带", "武科大的别称", 368, 126],
		],
		edges: [
			[1, 0, 567],
			[2, 1, 30],
			[4, 2, 50],
			[4, 3, 678],
			[5, 0, 800],
			[5, 3, 789],
			[6, 0, 555],
			[7, 0, 1],
		],
	},
	{
		month: "8 月",
		places: [
			["黄家湖", "风景宜人", 52, 126],
			["东湖", "风景也宜人", 210, 222],
			["黄鹤楼", "重修过几次，从远处看挺宏伟的", 52, 30],
			["华科", "与武大齐名", 210, 30],
			["武理工", "堪称984.5", 52, 222],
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
	},
];

function byId<T>(items: T[], id: number) {
	const item = items[id];
	if (item === undefined) throw new RangeError(`景点编号 ${id} 不存在`);
	return item;
}

export function tourMatrix(map: TourMap) {
	const rows: number[][] = map.places.map((_, i) =>
		map.places.map((_, j) => (i === j ? 0 : Number.POSITIVE_INFINITY)),
	);
	for (const [a, b, weight] of map.edges) {
		byId(rows, a)[b] = weight;
		byId(rows, b)[a] = weight;
	}
	return rows;
}

// 与当年的 print_shortist_path 一样，从终点跑 Dijkstra，顺着前驱就能打印正向路线。
export function tourRoute(map: TourMap, start: number, end: number) {
	const matrix = tourMatrix(map);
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
		directions: path.map((id) => byId(map.places, id)[0]).join(" → "),
	};
}
