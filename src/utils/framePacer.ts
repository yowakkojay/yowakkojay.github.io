// 出帧节流：动画帧来了不一定出画。每 round(刷新率 / 目标帧率) 个动画帧出一帧（60Hz 逐帧、
// 120Hz 隔帧、160Hz 每 3 帧），节奏是均匀的——按时间阈值卡会在"差一点"的地方多等一帧，反而抖。
//
// 刷新周期取最近 1 秒帧间隔直方图的 20% 分位：偶发的慢帧拉不高它，成簇的快帧（切回标签页后的
// 第一帧、可变刷新率）也拉不低它。
//
// 另有一道时间下限兜底：两次出画至少隔"目标间隔 / 1.75"。正常的屏幕上它永远不起作用（刷新率
// 不到目标 1.75 倍时本来就是逐帧），只在不限帧、时间戳成簇的环境里（headless 就是这样：一簇
// 几十个回调挤在 1ms 里）把出帧率压回 100 上下——那种环境里单靠数帧数是压不住的。

export const FRAME_MS = 1000 / 60; // 目标出帧间隔
export const MAX_STRIDE = 6; // 最多隔多少个动画帧出一帧

/** 刷新率不到目标的这么多倍时逐帧出画 */
const EVERY_FRAME_UNTIL = 1.75;

export interface FramePacer {
	/** 每个动画帧调用一次（now 是 rAF 给的时间戳）；返回这一帧要不要出画 */
	tick(now: number): boolean;
}

export function createFramePacer(
	targetMs: number = FRAME_MS,
	maxStride: number = MAX_STRIDE,
): FramePacer {
	const gaps = new Uint32Array(128); // 最近 1 秒的帧间隔直方图：每格 0.25ms，到 32ms
	const minGap = targetMs / EVERY_FRAME_UNTIL;
	let stride = 1;
	let count = 0;
	let win = 0;
	let last = Number.NaN;
	let drawnAt = Number.NaN;
	return {
		tick(now) {
			const elapsed = now - last;
			last = now;
			if (elapsed >= 0) {
				const bin = Math.min(127, Math.round(elapsed * 4));
				gaps[bin] = (gaps[bin] ?? 0) + 1;
			}
			if (now - win >= 1000) {
				win = now;
				let total = 0;
				for (const n of gaps) total += n;
				let seen = 0;
				let period = Number.POSITIVE_INFINITY;
				for (let b = 0; b < 128 && seen * 5 < total; b++) {
					period = (b + 0.5) / 4;
					seen += gaps[b] ?? 0;
				}
				gaps.fill(0);
				// 取整的分界放在 1.75 / 2.55，不在正中（1.5 / 2.5）：常见的 90Hz（1.5）、144Hz（2.4）
				// 都离分界够远，帧间隔有点抖动也不会在两个隔帧数之间来回跳
				const ratio = targetMs / period;
				stride = ratio < EVERY_FRAME_UNTIL ? 1 : Math.min(maxStride, Math.ceil(ratio - 0.55));
			}
			if (++count % stride !== 0) return false;
			if (now - drawnAt < minGap) return false;
			drawnAt = now;
			return true;
		},
	};
}
