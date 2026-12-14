// 来自文中 Python 示例的两组观测。原图为 64 × 64，坐标先行后列，从 0 开始。
const pattern = ["白灰灰", "白·白", "白灰灰"].join("");
const board = ["红蓝蓝", "红·蓝", "红蓝蓝"].join("");

export const arcCells = Array.from(pattern, (clue, index) => {
	const row = Math.floor(index / 3);
	const col = index % 3;
	const color = board[index];
	const expected = clue === "白" ? "红" : "蓝";
	return {
		clue,
		color,
		row: row + 1,
		col: col + 1,
		coordinate: `(${46 + (row - 1) * 8}, ${46 + (col - 1) * 8})`,
		mismatch: clue !== "·" && expected !== color,
	};
});

// 只展示原文中实际逐像素核对过的两组帧，不用方块数量反推其他帧的差异。
export const frameComparisons = [
	{ label: "第 3 步和第 38 步", blocks: 0, footer: 52 },
	{ label: "开局和第 1 步", blocks: 6 * 6, footer: 2 },
];
