// biome-ignore-all lint/style/noNonNullAssertion: 轨迹数组的行列由 active 和固定容量限定
export interface TrailRow {
	tx: Float32Array;
	ty: Float32Array;
	head: number;
	n: number;
}

type Upload = (
	from: number,
	count: number,
	rows: number,
	points: Float32Array<ArrayBuffer>,
) => void;

/** GPU 纹理与 CPU 环形缓冲使用同一列号。所有参赛粒子同步记录轨迹点。 */
export class TrailTextureUpload {
	private readonly capacity: number;
	private readonly upload: Upload;
	private stage = new Float32Array(0);
	private lastRound = -1;
	private lastN = 0;
	private lastHead = 0;

	constructor(capacity: number, upload: Upload) {
		this.capacity = capacity;
		this.upload = upload;
	}

	/** 上下文恢复或纹理重建，下一帧需要补齐全部有效列。 */
	reset() {
		this.lastN = 0;
	}

	sync(racers: readonly TrailRow[], active: number, round: number) {
		if (active === 0) return;
		const { n, head } = racers[0]!;
		const max = this.capacity;
		const reset = round !== this.lastRound || this.lastN === 0 || n < this.lastN;
		// 写满后每个新点把 head 推进一格。两次同步间最多追加一帧的模拟步数，小于一整圈。
		const shift = (head - this.lastHead + max) % max;
		const count = reset ? n : Math.min(n, n - this.lastN + shift);
		if (count > 0) {
			const from = count === n ? 0 : (this.lastHead + this.lastN) % max;
			const first = Math.min(count, max - from);
			this.writeColumns(racers, active, from, first);
			if (first < count) this.writeColumns(racers, active, 0, count - first);
		}
		this.lastRound = round;
		this.lastN = n;
		this.lastHead = head;
	}

	private writeColumns(racers: readonly TrailRow[], rows: number, from: number, count: number) {
		const floats = 2 * rows * count;
		if (this.stage.length < floats) this.stage = new Float32Array(floats);
		let dst = 0;
		for (let r = 0; r < rows; r++) {
			const t = racers[r]!;
			for (let col = from; col < from + count; col++) {
				this.stage[dst++] = t.tx[col]!;
				this.stage[dst++] = t.ty[col]!;
			}
		}
		this.upload(from, count, rows, this.stage);
	}
}
