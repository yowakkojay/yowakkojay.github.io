import { swapFunctions, type TransitionBeforePreparationEvent } from "astro:transitions/client";

type TabPages = {
	headers: Record<string, string>;
	bodies: Record<string, string>;
};

// 浏览器会中断移出文档的元素上正在进行的 CSS 过渡。栏目间只换正文，
// 进出首页时同步替换带动画设置的工具区，玻璃、滑块和手势监听器始终在原处。
export function getTabSwap(next: Document) {
	const main = document.getElementById("main");
	const nextMain = next.getElementById("main");
	const actions = document.querySelector("#main-header .glass-actions");
	const nextActions = next.querySelector("#main-header .glass-actions");
	if (!main || !nextMain || !actions || !nextActions) return;
	const replaceActions =
		Boolean(actions.querySelector("#hero-optimizer")) !==
			Boolean(nextActions.querySelector("#hero-optimizer")) ||
		actions.querySelector('dialog[open], [aria-expanded="true"]') ||
		document.documentElement.classList.contains("theme-transition");
	return () => {
		swapFunctions.deselectScripts(next);
		swapFunctions.swapRootAttributes(next);
		swapFunctions.swapHeadElements(next);
		for (const announcer of document.querySelectorAll("body > .astro-route-announcer")) {
			announcer.remove();
		}
		if (replaceActions) actions.replaceWith(nextActions);
		swapFunctions.swapBodyElement(nextMain, main);
	};
}

// 只预取静态 HTML。实际打开栏目时才解析对应页面、加载图片和运行脚本。
export function prepareTabPages() {
	const touch = matchMedia("(hover: none)");
	const connection = (
		navigator as Navigator & {
			connection?: { saveData?: boolean; effectiveType?: string };
		}
	).connection;
	if (
		!touch.matches ||
		!window.DecompressionStream ||
		connection?.saveData ||
		connection?.effectiveType?.includes("2g")
	)
		return;

	const load = async () => {
		if (document.hidden || !navigator.onLine) return;
		try {
			const response = await fetch("/tab-pages.bin", { priority: "low" });
			if (!response.ok || !response.body) return;
			const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
			const snapshot: TabPages = await new Response(stream).json();
			if (!snapshot.headers || !snapshot.bodies) return;
			// 仅在页面缓存有效期内复用。过期时一并释放 HTML 和监听器。
			const lifetime = Math.max(0, 600 - Number(response.headers.get("Age"))) * 1000;
			if (!lifetime) return;
			document.addEventListener(
				"astro:before-preparation",
				(event) => {
					if (touch.matches) useTabPage(event as TransitionBeforePreparationEvent, snapshot);
				},
				{ signal: AbortSignal.timeout(lifetime) },
			);
		} catch {
			// 弱网或旧部署缺少快照时，由路由器按原路径取页面。
		}
	};
	const onLoad = () => {
		if (window.requestIdleCallback) window.requestIdleCallback(load);
		else window.setTimeout(load, 300);
	};
	if (document.readyState === "complete") onLoad();
	else window.addEventListener("load", onLoad, { once: true });
}

function useTabPage(navigation: TransitionBeforePreparationEvent, pages: TabPages) {
	const { to, formData, sourceElement } = navigation;
	if (
		formData ||
		to.origin !== location.origin ||
		to.search ||
		to.hash ||
		!(
			sourceElement?.closest("glass-navigation, .glass-brand") ||
			navigation.navigationType === "traverse"
		)
	)
		return;
	const { pathname } = to;
	if (!pages.headers[pathname] || !pages.bodies[pathname]) return;
	const html = pages.headers[pathname] + pages.bodies[pathname];
	const next = new DOMParser().parseFromString(html, "text/html");
	// 跨部署或遇到新样式表时，交给默认加载器处理版本和样式预加载。
	const styles = new Set(Array.from(document.styleSheets, (sheet) => sheet.href));
	if (
		!next.querySelector("meta[name=astro-view-transitions-enabled]") ||
		!Array.from(next.scripts).some((script) => script.src === import.meta.url) ||
		Array.from(next.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]")).some(
			(link) => !styles.has(link.href),
		)
	)
		return;
	for (const node of next.querySelectorAll("noscript")) node.remove();
	navigation.loader = async () => {
		navigation.newDocument = next;
	};
}
