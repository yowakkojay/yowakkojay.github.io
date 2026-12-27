import assert from "node:assert/strict";
import test from "node:test";
import { tourMaps, tourMatrix, tourRoute } from "../src/utils/tourGuide.ts";

test("课设的两版地图都保留了同一条距离为 1 的路", () => {
	for (const [month, count, wust, alias] of [
		["3 月", 8, 0, 7],
		["8 月", 7, 5, 6],
	] as const) {
		const map = tourMaps.find((item) => item.month === month);
		assert.ok(map);
		assert.equal(map.places.length, count);
		assert.equal(map.edges.length, count);
		assert.deepEqual(tourRoute(map, wust, alias), {
			path: [wust, alias],
			distance: 1,
			directions: "武科大 → 武科带",
		});
	}
});

test("换路线会绕过更长的路段，距离与原版 C++ 的查询结果一致", () => {
	assert.deepEqual(tourRoute(tourMaps[0], 3, 7), {
		path: [3, 4, 2, 1, 0, 7],
		distance: 1326,
		directions: "武理工 → 北大 → 武大 → 华科 → 武科大 → 武科带",
	});
	assert.deepEqual(tourRoute(tourMaps[1], 2, 4), {
		path: [2, 3, 5, 1, 4],
		distance: 2164,
		directions: "黄鹤楼 → 华科 → 武科大 → 东湖 → 武理工",
	});
});

test("隐藏菜单 999 只显示直达距离", () => {
	const matrix = tourMatrix(tourMaps[1]);
	assert.equal(matrix[2]?.[4], Number.POSITIVE_INFINITY);
	assert.equal(matrix[3]?.[5], 77);
	assert.equal(matrix[5]?.[3], 77);
	assert.equal(matrix[5]?.[5], 0);
});

// 从两个原版 C++ 程序的输出摘录，按景点编号只存上三角（不含对角线）。
test("两版地图所有起终点的距离都与原程序一致", () => {
	const originals = [
		[
			[567, 597, 1325, 647, 800, 555, 1],
			[30, 758, 80, 1367, 1122, 568],
			[728, 50, 1397, 1152, 598],
			[678, 789, 1880, 1326],
			[1447, 1202, 648],
			[1355, 801],
			[556],
		],
		[
			[1245, 567, 533, 1743, 456, 457],
			[1666, 866, 498, 789, 790],
			[800, 2164, 877, 878],
			[1364, 77, 78],
			[1287, 1288],
			[1],
		],
	];
	for (const [month, map] of tourMaps.entries()) {
		for (const i of map.places.keys()) {
			assert.equal(tourRoute(map, i, i).distance, 0);
			for (let j = i + 1; j < map.places.length; j++) {
				const expected = originals[month]?.[i]?.[j - i - 1];
				assert.equal(tourRoute(map, i, j).distance, expected);
				assert.equal(tourRoute(map, j, i).distance, expected);
			}
		}
	}
});
