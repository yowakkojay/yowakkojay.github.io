// 用固定分辨率做一次阈值实验，计算量与设备的像素密度无关。
export const sampleWidth = 192;
export const sampleHeight = 124;
export const sampleSize = sampleWidth * sampleHeight;

export type Strip = { top: number; end: number };
export type Segment = { start: number; end: number };

// 旧截图已经覆盖青色标记，红色通道仍能近似区分引导线和浅色地面。
export function sampleBrightness(rgba: Uint8ClampedArray) {
	const values = new Uint8Array(sampleSize);
	for (let i = 0; i < values.length; i++) values[i] = rgba[i * 4] ?? 0;
	return values;
}

// 寻找采样带内最宽的连续深色区域。零散的暗点、整幅黑屏都不应驱动转向。
function findLine(pixels: Uint8Array, threshold: number, area: Strip): Segment | null {
	const minimum = Math.ceil((area.end - area.top) * 0.18);
	let start = 0;
	let widest = 0;
	let best = 0;
	for (let x = 0; x < sampleWidth; x++) {
		let count = 0;
		for (let y = area.top; y < area.end; y++) {
			if ((pixels[y * sampleWidth + x] ?? 256) <= threshold) count++;
		}
		if (count < minimum) start = x + 1;
		else if (x + 1 - start > widest) {
			best = start;
			widest = x + 1 - start;
		}
	}
	return widest < 5 || widest >= sampleWidth * 0.92 ? null : { start: best, end: best + widest };
}

export function scanLine(pixels: Uint8Array, threshold: number, position: number | null) {
	// 将复盘里的 0–40、40–300 行按 480 行等比例缩到小图上。
	const split = Math.round((sampleHeight * 40) / 480);
	if (position === null) {
		const top = { top: 0, end: split };
		const straight = findLine(pixels, threshold, top);
		if (straight) return { area: top, line: straight };
	}
	const start = position === null ? split : Math.round(((sampleHeight - split) * position) / 100);
	const area = {
		top: start,
		end: position === null ? Math.round((sampleHeight * 300) / 480) : start + split,
	};
	return { area, line: findLine(pixels, threshold, area) };
}

export function steering(line: Segment | null, reference: number, gain: number) {
	if (!line) return null;
	const center = (line.start + line.end) / 2 / sampleWidth;
	const offset = 2 * (center - reference / 100);
	const output = gain === 0 ? 0 : Math.max(-1, Math.min(1, offset * gain));
	const direction = Math.abs(output) < 0.08 ? "直行" : output < 0 ? "向左转" : "向右转";
	return { center, output, direction };
}
