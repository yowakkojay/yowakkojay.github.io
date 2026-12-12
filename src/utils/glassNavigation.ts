type LinkGeometry = ReturnType<typeof measureLink>;
export type Gesture = {
	pointerId: number;
	startX: number;
	startY: number;
	navLeft: number;
	links: LinkGeometry[];
	grabRatio: number;
	clientX: number;
	clientY: number;
	lastMoveTime: number;
	velocity: number;
	dragging: boolean;
};

export function measureLink(link: HTMLAnchorElement) {
	const x = link.offsetLeft;
	const width = link.offsetWidth;
	return { link, x, y: link.offsetTop, width, height: link.offsetHeight, center: x + width / 2 };
}

export function getDragDirection(gesture: Gesture, clientX: number, clientY: number) {
	const horizontal = Math.abs(clientX - gesture.startX);
	const vertical = Math.abs(clientY - gesture.startY);
	if (Math.max(horizontal, vertical) < 6) return null;
	return horizontal > vertical ? "horizontal" : "vertical";
}

export function getDragBox(gesture: Gesture, clientX: number) {
	const { links, navLeft, grabRatio } = gesture;
	const first = links[0];
	const last = links.at(-1);
	if (!first || !last) return null;

	const pointer = clientX - navLeft;
	let before = first;
	let after = first;
	for (const item of links) {
		after = item;
		if (pointer <= item.center) break;
		before = item;
	}

	const span = after.center - before.center;
	const mix = span > 0 ? (pointer - before.center) / span : 0;
	const width = before.width + (after.width - before.width) * mix;
	const height = before.height + (after.height - before.height) * mix;
	const left = pointer - grabRatio * width;
	const x = Math.max(first.x, Math.min(left, last.x + last.width - width));
	return { x, y: first.y, width, height, overshoot: left - x };
}

export const chipPoseProperties = [
	"width",
	"height",
	"translate",
	"scale",
	"transform",
	"opacity",
	"box-shadow",
	"filter",
];

// 完整换页时，在新滑块第一次绘制前交接当前的位置与高光。
export function copyGlassPose({
	nextHeader,
	header,
	headerTint,
	navTint,
	indicator,
	reducedMotion,
	ready,
}: {
	nextHeader: HTMLElement;
	header: HTMLElement;
	headerTint: HTMLElement;
	navTint: HTMLElement;
	indicator: HTMLElement;
	reducedMotion: boolean;
	ready: boolean;
}) {
	nextHeader.toggleAttribute("data-warp", header.hasAttribute("data-warp"));
	for (const [selector, source] of [
		[":scope > .glass-tint", headerTint],
		[".glass-nav > .glass-tint", navTint],
	] as const) {
		const nextTint = nextHeader.querySelector<HTMLElement>(selector);
		for (const property of ["--glass-x", "--light-angle"]) {
			nextTint?.style.setProperty(property, source.style.getPropertyValue(property));
		}
	}
	const nextIndicator = nextHeader.querySelector<HTMLElement>(".glass-indicator");
	if (reducedMotion || !ready || !nextIndicator) return;
	// 松手后会先在旧页面回弹，换页时读到的是实际画出来的形状。
	const renderedChip = getComputedStyle(indicator);
	nextIndicator.style.transition = "none";
	for (const property of chipPoseProperties) {
		nextIndicator.style.setProperty(property, renderedChip.getPropertyValue(property));
	}
}
