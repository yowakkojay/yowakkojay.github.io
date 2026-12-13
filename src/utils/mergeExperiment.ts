export type MergeRule = "left-first" | "right-first";
export type MergeItem = "2" | "4" | "5" | "5★";
export const MERGE_MEETING_STEP = 8;
export const MERGE_LAST_STEP = 10;

function takeNext(left: MergeItem[], right: MergeItem[], rule: MergeRule) {
	const a = left[0];
	const b = right[0];
	if (a === undefined || b === undefined) return left.shift() ?? right.shift();
	const l = Number.parseInt(a, 10);
	const r = Number.parseInt(b, 10);
	const takeLeft = rule === "left-first" ? l <= r : l < r;
	return takeLeft ? left.shift() : right.shift();
}

// 每一步都从同一组输入计算，可以在任意一步换规则或回退。
export function mergeFrame(step: number, rule: MergeRule) {
	const index = Math.max(0, Math.min(MERGE_LAST_STEP, Math.trunc(step) || 0));
	const left: MergeItem[] = ["5", "2"];
	const right: MergeItem[] = ["5★", "4"];
	const output: MergeItem[] = [];
	if (index >= 3) left.reverse();
	if (index >= 4) right.reverse();
	// 第 8 步暂停在两个 5 相等的地方，先比较，下一步再取数。
	const taken = Math.max(0, index - 5 - Number(index >= MERGE_MEETING_STEP));
	for (let i = 0; i < taken; i++) {
		const item = takeNext(left, right, rule);
		if (item) output.push(item);
	}
	const stable = rule === "left-first";
	const text = [
		"星号只用来区分两个 5，不参与大小比较。",
		"先从中间切开，左右各有两个数。",
		"再拆一次。每组只剩一个数，已经有序了。",
		"左边的 5 和 2 合并，2 在前。",
		"右边的 5★ 和 4 合并，4 在前。",
		"最后一次归并，每次都看两边排头的数。",
		"2 比 4 小，先拿走左边的 2。",
		"4 比 5 小，再拿走右边的 4。",
		stable ? "5 ≤ 5 成立，下一步取左边的 5。" : "5 < 5 不成立，下一步取右边的 5★。",
		stable ? "5 先放进结果，右边还剩 5★。" : "5★ 先放进结果，左边还剩 5。",
		stable
			? "5 还在 5★ 前面。相等的数保留了原来的顺序，这叫稳定排序。"
			: "5★ 跑到了 5 前面。数值排对了，相等的数却换了顺序。",
	][index];
	const stage = index < 3 ? index : index < 5 ? 3 : index < MERGE_LAST_STEP ? 4 : 5;
	return { stage, left, right, output, text: text ?? "" };
}
