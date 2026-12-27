import assert from "node:assert/strict";
import test from "node:test";
import { tourMap, tourMatrix, tourRoute } from "../src/utils/tourGuide.ts";

test("验收版的七个景点中，武科大和武科带分别是 5 号和 6 号", () => {
	assert.deepEqual(
		tourMap.places.map(([name]) => name),
		["黄家湖", "东湖", "黄鹤楼", "华科", "武理工", "武科大", "武科带"],
	);
	assert.equal(tourMap.edges.length, 7);
	assert.deepEqual(tourMap.edges.at(-1), [6, 5, 1]);
	assert.deepEqual(tourRoute(5, 6), {
		path: [5, 6],
		distance: 1,
		directions: "武科大 → 武科带",
	});
});

test("黄鹤楼到武理工的最短路线与原版 C++ 的查询结果一致", () => {
	assert.deepEqual(tourRoute(2, 4), {
		path: [2, 3, 5, 1, 4],
		distance: 2164,
		directions: "黄鹤楼 → 华科 → 武科大 → 东湖 → 武理工",
	});
});

test("隐藏菜单 999 只显示直达距离", () => {
	const matrix = tourMatrix();
	assert.equal(matrix[2]?.[4], Number.POSITIVE_INFINITY);
	assert.equal(matrix[3]?.[5], 77);
	assert.equal(matrix[5]?.[3], 77);
	assert.equal(matrix[5]?.[5], 0);
});

// 按景点编号摘录 8 月版 C++ 程序的输出，只存上三角（不含对角线）。
test("验收版地图所有起终点的距离都与原程序一致", () => {
	const original = [
		[1245, 567, 533, 1743, 456, 457],
		[1666, 866, 498, 789, 790],
		[800, 2164, 877, 878],
		[1364, 77, 78],
		[1287, 1288],
		[1],
	];
	for (const i of tourMap.places.keys()) {
		assert.equal(tourRoute(i, i).distance, 0);
		for (let j = i + 1; j < tourMap.places.length; j++) {
			const expected = original[i]?.[j - i - 1];
			assert.equal(tourRoute(i, j).distance, expected);
			assert.equal(tourRoute(j, i).distance, expected);
		}
	}
});
