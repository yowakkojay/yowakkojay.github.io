export const diceChoices = [1, 2, 5, 30] as const;
export type DiceCount = (typeof diceChoices)[number];
export const maxGroups = 5000;
export const batchGroups = 250;
// 柱中心从 1.0 到 6.0，期望 3.5 正好在中间，避免把对称分布分到不对称的区间。
export const binCount = 51;

export function meanBin(mean: number): number {
	return Math.max(0, Math.min(binCount - 1, Math.round((mean - 1) * 10)));
}

export function theoreticalHistogram(dice: DiceCount): number[] {
	let sums = [1];
	for (let i = 0; i < dice; i++) {
		const next = Array<number>(sums.length + 6).fill(0);
		for (let sum = 0; sum < sums.length; sum++) {
			for (let face = 1; face <= 6; face++) {
				next[sum + face] = (next[sum + face] ?? 0) + (sums[sum] ?? 0) / 6;
			}
		}
		sums = next;
	}
	const bins = Array<number>(binCount).fill(0);
	for (let sum = dice; sum < sums.length; sum++) {
		const bin = meanBin(sum / dice);
		bins[bin] = (bins[bin] ?? 0) + (sums[sum] ?? 0);
	}
	return bins;
}

export interface DiceState {
	bins: number[];
	groups: number;
	total: number;
}
export function emptyDiceState(): DiceState {
	return { bins: Array<number>(binCount).fill(0), groups: 0, total: 0 };
}

/** One click is capped at 250 groups / 7,500 die rolls. */
export function addDiceGroups(
	state: DiceState,
	dice: DiceCount,
	random: () => number = Math.random,
): DiceState {
	const next = { bins: [...state.bins], groups: state.groups, total: state.total };
	const count = Math.max(0, Math.min(batchGroups, maxGroups - state.groups));
	for (let group = 0; group < count; group++) {
		let sum = 0;
		for (let die = 0; die < dice; die++) sum += 1 + Math.floor(random() * 6);
		const bin = meanBin(sum / dice);
		next.bins[bin] = (next.bins[bin] ?? 0) + 1;
		next.total += sum / dice;
		next.groups++;
	}
	return next;
}

export function histogramBars(values: number[], dice: DiceCount): string {
	const peak = Math.max(...values, 0.001);
	// 小组保留每个可取的均值，30 枚时每三个相邻均值归入同一柱。
	const width = Math.max(5, 50 / dice) * 0.86;
	return values
		.map((value, index) => {
			if (!value) return "";
			const x = 60 + index * 5 - width / 2;
			const height = (value / peak) * 126;
			return `<rect x="${x.toFixed(2)}" y="${(150 - height).toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}" rx="1"><title>均值 ${(1 + index / 10).toFixed(1)} · ${(value * 100).toFixed(1)}%</title></rect>`;
		})
		.join("");
}
