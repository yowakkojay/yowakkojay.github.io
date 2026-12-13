/** Population standard deviation over this complete, illustrative group. */
export const REWARD_EPSILON = 1e-4;
export const rewardPresets = [
	{ name: "只看对错", scores: [1, 0, 0, 0] },
	{ name: "全部同分", scores: [0.1, 0.1, 0.1, 0.1] },
	{ name: "只奖励格式", scores: [0.1, 0.1, 0, 0.1] },
	{ name: "答案加格式", scores: [1.1, 0.1, 0, 0.1] },
] as const;

export function groupAdvantages(scores: readonly number[]) {
	if (scores.length === 0 || scores.some((score) => !Number.isFinite(score))) {
		throw new RangeError("奖励需要是一组有限数值");
	}
	const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
	const variance = scores.reduce((sum, score) => sum + (score - mean) ** 2, 0) / scores.length;
	const std = Math.sqrt(variance);
	return { mean, std, advantages: scores.map((score) => (score - mean) / (std + REWARD_EPSILON)) };
}

export function rewardReading(scores: readonly number[], result = groupAdvantages(scores)) {
	const { std, advantages } = result;
	if (std < 1e-12)
		return "四条回答同分，减去均值就都变成了 0。哪怕每条都给满分，也分不出该鼓励哪一条。";
	const [a, b, c, d] = scores;
	if (a !== undefined && c !== undefined && a === b && a === d && c < a)
		return "B 和 D 都答错了，可它们把答案写进了方框，拿到的优势和 A 一样高。";
	if (a !== undefined && b !== undefined && c !== undefined && d === b && a > b && b > c)
		return "B 和 D 虽然有格式分，分数仍低于组内均值。只有答对的 A 拿到了正优势。";
	const positive = advantages.flatMap((value, index) =>
		value > 1e-9 ? [String.fromCharCode(65 + index)] : [],
	);
	return `${positive.join("、")} 的奖励高于组内均值，优势为正。试试只改一条回答的分数，看看其他三条的优势怎么变。`;
}
