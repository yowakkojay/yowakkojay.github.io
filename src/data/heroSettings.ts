// Hero 画布的可持久化外观设置（外观设置面板 ↔ 画布共享）：档位、存储键与读写。
// 两边各自从 localStorage 读初始值，不依赖彼此的初始化顺序；之后的变更走事件
// （hero-speed-change），由面板负责落盘。

/** 动画速度档位（×）。1× 是设计稿的节奏；地形游走、优化器步进与每轮时长共用同一个
 *  模拟时钟，倍速只是改变它走得快慢。相邻档位比值 1.2–2，两端各留两个八度。 */
export const HERO_SPEED_STOPS: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
export const HERO_DEFAULT_SPEED = 1;

const SPEED_KEY = "hero-speed";

export function isHeroSpeed(value: unknown): value is number {
	return typeof value === "number" && HERO_SPEED_STOPS.includes(value);
}

/** 上次选的速度；没存过、存的不是档位之一、或存储被禁用时退回默认 */
export function readHeroSpeed(): number {
	try {
		const speed = Number(localStorage.getItem(SPEED_KEY)); // 没存过时 Number(null) = 0，同样不是档位
		return isHeroSpeed(speed) ? speed : HERO_DEFAULT_SPEED;
	} catch {
		return HERO_DEFAULT_SPEED;
	}
}

export function saveHeroSpeed(speed: number) {
	if (!isHeroSpeed(speed)) return;
	try {
		localStorage.setItem(SPEED_KEY, String(speed));
	} catch {
		// 存不了就算了，本次会话内仍然有效
	}
}
