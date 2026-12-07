// biome-ignore-all lint/style/noNonNullAssertion: 采样数组与档位表的下标都在循环边界之内，热循环里不做判空
// Hero 画布等高线的 marching squares，纯计算、不碰 Canvas：线段落点通过 sink 写出
// （生产环境传 CanvasRenderingContext2D，测试里传一个记录器）。
//
// 分两步：
//   1. bucketContourCells：扫一遍采样网格，把每个格子记到它跨过的每条等高线名下；
//   2. traceContour：一条等高线只走它名下的格子，把线段追加到当前路径。
// 朴素写法是每条等高线各扫一遍整个网格（23 条 × 约两万格，其中九成以上的格子根本不跨
// 这条线），而地形追踪是首页每帧 JS 开销里最大的一块。两步走画出的线段与朴素写法逐段
// 相同，tests/hero-contours.test.ts 以朴素写法为基准逐段比对。

/** 路径落点；CanvasRenderingContext2D 满足它 */
export interface PathSink {
	moveTo(x: number, y: number): void;
	lineTo(x: number, y: number): void;
}

/** 采样网格：场值行优先，共 nx × ny 个采样点；rowMin / rowMax 是每一行的最小 / 最大值 */
export interface ContourGrid {
	field: Float32Array;
	nx: number;
	ny: number;
	cell: number;
	rowMin: Float32Array;
	rowMax: Float32Array;
}

/** 各条等高线名下的格子下标（左上角采样点的下标），升序 */
export interface ContourBuckets {
	/** 第 k 条等高线的格子是 cells.subarray(k × capacity, k × capacity + counts[k]) */
	cells: Int32Array;
	counts: Int32Array;
	capacity: number;
}

/** 一条等高线最多跨遍所有格子，所以每条的容量都是格子总数 */
export function createContourBuckets(levelCount: number, cellCount: number): ContourBuckets {
	return {
		cells: new Int32Array(levelCount * cellCount),
		counts: new Int32Array(levelCount),
		capacity: cellCount,
	};
}

/** 第 k 条等高线名下的格子（配合 bucketContourCells 的结果使用） */
export function bucketCells(buckets: ContourBuckets, k: number): Int32Array {
	const start = k * buckets.capacity;
	return buckets.cells.subarray(start, start + buckets.counts[k]!);
}

/**
 * 把每个格子记到它跨过的等高线名下。格子跨过 L ⟺ 四个角不全在 L 的同一侧，和
 * traceContour 里判断"是不是 0 / 15"用的是同一组比较，两边不会漏也不会多。
 * levels 须单调不减：画布里是等距的，下标先按等距估、再按实际档位值校正，不等距也能用。
 */
export function bucketContourCells(
	grid: ContourGrid,
	levels: readonly number[],
	out: ContourBuckets,
): void {
	const { field, nx, ny } = grid;
	out.counts.fill(0);
	const count = levels.length;
	if (count === 0) return;
	const first = levels[0]!;
	const step = count > 1 ? levels[1]! - first : 1;

	// 不小于 v 的最小档位下标（全都比 v 小则为 count）
	const atLeast = (v: number) => {
		let k = step > 0 ? Math.ceil((v - first) / step) : 0;
		if (!(k > 0))
			k = 0; // 负数或 NaN
		else if (k > count) k = count;
		while (k > 0 && levels[k - 1]! >= v) k--;
		while (k < count && levels[k]! < v) k++;
		return k;
	};

	// 格子下标 = 左上角采样点的下标（每行 nx − 1 个格子，但下标按 nx 一行编）
	for (let j = 0; j < ny - 1; j++) {
		const r0 = j * nx;
		const r1 = r0 + nx;
		for (let i = 0; i < nx - 1; i++) {
			const a = field[r0 + i]!;
			const b = field[r0 + i + 1]!;
			const d = field[r1 + i]!;
			const e = field[r1 + i + 1]!;
			let lo = a;
			if (b < lo) lo = b;
			if (d < lo) lo = d;
			if (e < lo) lo = e;
			let hi = a;
			if (b > hi) hi = b;
			if (d > hi) hi = d;
			if (e > hi) hi = e;
			if (lo === hi) continue; // 平的格子（核的支撑之外场值恒为 0）不跨任何等高线
			// 跨过的是落在 [lo, hi) 里的档位
			const end = atLeast(hi);
			const cells = out.cells;
			const counts = out.counts;
			const capacity = out.capacity;
			for (let k = atLeast(lo); k < end; k++) {
				cells[k * capacity + counts[k]!] = r0 + i;
				counts[k] = counts[k]! + 1;
			}
		}
	}
}

/** 只走这个矩形范围里的格子（指针聚光用）：含 i0 / j0，不含 i1 / j1 */
export interface ContourBounds {
	i0: number;
	i1: number;
	j0: number;
	j1: number;
}

/**
 * 把场值等于 L 的等值线段追加到 sink 的当前路径；beginPath / stroke 由调用方负责。
 * cells 是这条等高线名下的格子（升序），要么是 bucketContourCells 分好的，要么是全网格。
 */
export function traceContour(
	sink: PathSink,
	grid: ContourGrid,
	L: number,
	cells: Int32Array,
	bounds?: ContourBounds,
): void {
	const { field, nx, cell, rowMin, rowMax } = grid;
	const len = cells.length;
	for (let n = 0; n < len; n++) {
		const c = cells[n]!;
		const j = (c / nx) | 0;
		if (bounds) {
			if (j >= bounds.j1) break; // cells 升序：走出范围就不用看了
			if (j < bounds.j0) continue;
		}
		const r0 = j * nx;
		const i = c - r0;
		if (bounds && (i < bounds.i0 || i >= bounds.i1)) continue;
		// 整行都在同一侧（含恰好等于 L）就跳过。对进了桶的格子，它只在采样值恰好等于档位时才会
		// 命中，那时少掉的只是贴着格子边的退化线段；原样保留是为了与优化前逐段一致
		if (L <= Math.min(rowMin[j]!, rowMin[j + 1]!) || L >= Math.max(rowMax[j]!, rowMax[j + 1]!)) {
			continue;
		}
		const r1 = r0 + nx;
		const a = field[r0 + i]!;
		const b = field[r0 + i + 1]!;
		const e = field[r1 + i + 1]!;
		const d = field[r1 + i]!;
		const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (e > L ? 2 : 0) | (d > L ? 1 : 0);
		if (idx === 0 || idx === 15) continue;
		const x = i * cell;
		const y = j * cell;
		// 四条边上的线性插值点
		const tx = x + ((L - a) / (b - a)) * cell; // 上
		const ry = y + ((L - b) / (e - b)) * cell; // 右
		const bx = x + ((L - d) / (e - d)) * cell; // 下
		const ly = y + ((L - a) / (d - a)) * cell; // 左
		switch (idx) {
			case 1:
			case 14:
				sink.moveTo(x, ly);
				sink.lineTo(bx, y + cell);
				break;
			case 2:
			case 13:
				sink.moveTo(bx, y + cell);
				sink.lineTo(x + cell, ry);
				break;
			case 3:
			case 12:
				sink.moveTo(x, ly);
				sink.lineTo(x + cell, ry);
				break;
			case 4:
			case 11:
				sink.moveTo(tx, y);
				sink.lineTo(x + cell, ry);
				break;
			case 6:
			case 9:
				sink.moveTo(tx, y);
				sink.lineTo(bx, y + cell);
				break;
			case 7:
			case 8:
				sink.moveTo(tx, y);
				sink.lineTo(x, ly);
				break;
			default: {
				// 5 / 10：鞍点格，用中心值决定哪一对角连通
				const joined = (a + b + e + d) / 4 > L;
				const isolateTR = idx === 5 ? !joined : joined;
				if (isolateTR) {
					sink.moveTo(tx, y);
					sink.lineTo(x + cell, ry);
					sink.moveTo(x, ly);
					sink.lineTo(bx, y + cell);
				} else {
					sink.moveTo(tx, y);
					sink.lineTo(x, ly);
					sink.moveTo(bx, y + cell);
					sink.lineTo(x + cell, ry);
				}
			}
		}
	}
}
