const headingSelector = "[data-reading-body] :is(h2,h3,h4)[id]";

function currentHeading(headings: HTMLElement[]) {
	let low = 0;
	let high = headings.length;
	const line = Math.max(110, window.innerHeight * 0.24);
	while (low < high) {
		const mid = (low + high) >>> 1;
		const heading = headings[mid];
		if (heading && heading.getBoundingClientRect().top <= line) low = mid + 1;
		else high = mid;
	}
	return headings[low - 1];
}

// 桌面侧栏、手机目录共用一个导航树。只在打开弹窗时移动节点，避免重复链接和监听器。
export function bindOutline() {
	const details = document.querySelector<HTMLDetailsElement>("#post-toc");
	const summary = details?.querySelector("summary");
	const nav = document.getElementById("article-outline");
	const sheet = document.querySelector<HTMLDialogElement>("#toc-sheet");
	const trigger = document.querySelector<HTMLButtonElement>("#toc-trigger");
	const brand = document.querySelector<HTMLElement>("#main-header .glass-brand");
	if (!details || !summary || !nav || !sheet || !trigger || !brand) return;

	const controller = new AbortController();
	const { signal } = controller;
	const mobile = matchMedia("(width < 64rem)");
	const headings = Array.from(document.querySelectorAll<HTMLElement>(headingSelector));
	const links = new Map(
		Array.from(nav.querySelectorAll("a"), (a) => [decodeURIComponent(a.hash.slice(1)), a]),
	);
	const label = trigger.querySelector("span");
	let active: HTMLAnchorElement | undefined;
	brand.after(trigger);

	const highlight = () => {
		const heading = currentHeading(headings);
		const link = heading && links.get(heading.id);
		if (active === link) return;
		active?.removeAttribute("aria-current");
		active = link;
		active?.setAttribute("aria-current", "location");
		if (label) label.textContent = link?.textContent ?? "";
		trigger.setAttribute(
			"aria-label",
			link ? `打开文章目录，当前位于${link.textContent}` : "打开文章目录",
		);
		if (active && !mobile.matches && details.open) {
			const row = active.getBoundingClientRect();
			const panel = nav.getBoundingClientRect();
			if (row.top < panel.top || row.bottom > panel.bottom) {
				nav.scrollTop += row.top - panel.top - panel.height / 3;
			}
		}
	};
	const showTrigger = (show: boolean) => {
		trigger.hidden = !show;
		brand.style.display = show ? "none" : "";
	};
	const headerObserver = new IntersectionObserver(([entry]) => {
		if (entry) showTrigger(mobile.matches && entry.boundingClientRect.bottom < 0);
	});
	headerObserver.observe(summary);
	const observer = new IntersectionObserver(highlight, { rootMargin: "0px 0px -60px 0px" });
	for (const heading of headings) observer.observe(heading);
	document.addEventListener("scrollend", highlight, { signal });

	const restore = () => {
		if (nav.parentElement !== sheet) return;
		for (const button of nav.querySelectorAll("button")) button.remove();
		details.append(nav);
	};
	const open = () => {
		if (sheet.open) return;
		highlight();
		sheet.append(nav);
		const selected = active ?? nav.querySelector("a");
		for (const group of nav.querySelectorAll<HTMLOListElement>(":scope > ol > li > ol")) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = "⌄";
			button.setAttribute("aria-label", `展开或收起 ${group.previousElementSibling?.textContent}`);
			button.ariaExpanded = String(group.parentElement?.contains(selected));
			button.onclick = () => {
				button.ariaExpanded = String(button.ariaExpanded !== "true");
			};
			group.before(button);
		}
		sheet.showModal();
		if (selected)
			nav.scrollTop +=
				selected.getBoundingClientRect().top -
				nav.getBoundingClientRect().top -
				nav.clientHeight / 3;
	};
	summary.addEventListener(
		"click",
		(event) => {
			if (!mobile.matches || !sheet.showModal) return;
			event.preventDefault();
			open();
		},
		{ signal },
	);
	trigger.addEventListener("click", open, { signal });
	sheet.addEventListener(
		"close",
		() => {
			if (!sheet.open) restore();
		},
		{ signal },
	);
	sheet.addEventListener(
		"click",
		(e) => {
			if (e.target === sheet || (e.target instanceof Element && e.target.closest("a")))
				sheet.close();
		},
		{ signal },
	);
	const resize = () => {
		if (sheet.open) sheet.close();
		restore();
		details.open = !mobile.matches;
		showTrigger(mobile.matches && summary.getBoundingClientRect().bottom < 0);
		highlight();
	};
	mobile.addEventListener("change", resize, { signal });
	resize();
	return () => {
		controller.abort();
		headerObserver.disconnect();
		observer.disconnect();
		if (sheet.open) sheet.close();
		restore();
		showTrigger(false);
		details.after(trigger);
	};
}

// 仅在离开时记位置。用章节锚点适应横竖屏和字体变化，宽度没变时保留段内偏移。
export function bindReadingPosition() {
	const body = document.querySelector<HTMLElement>("[data-reading-body]");
	const resume = document.getElementById("resume-reading");
	const button = resume?.querySelector("button");
	if (!body || !resume || !button) return;
	const key = `reading:${location.pathname}`;
	const headings = Array.from(body.querySelectorAll<HTMLElement>(":is(h2,h3,h4)[id]"));
	const controller = new AbortController();
	const { signal } = controller;
	let pending = false;

	try {
		const mark = JSON.parse(localStorage.getItem(key) ?? "null");
		const heading = headings.find((h) => h.id === mark?.id);
		if (heading && !location.hash && window.scrollY < 100 && Number.isFinite(mark.offset)) {
			pending = true;
			resume.hidden = false;
			button.textContent = `继续阅读 · ${heading.textContent}`;
			button.addEventListener(
				"click",
				() => {
					pending = false;
					resume.hidden = true;
					const delta = body.clientWidth === mark.width ? mark.offset : -110;
					window.scrollTo({
						top: window.scrollY + heading.getBoundingClientRect().top + delta,
						behavior: "instant",
					});
				},
				{ signal },
			);
		}
	} catch {
		/* 存储被禁用仍可正常阅读 */
	}

	const save = () => {
		try {
			const heading = currentHeading(headings);
			if (pending && !heading) return;
			if (!heading || window.scrollY < 240 || body.getBoundingClientRect().bottom <= innerHeight) {
				localStorage.removeItem(key);
				return;
			}
			localStorage.setItem(
				key,
				JSON.stringify({
					id: heading.id,
					offset: -heading.getBoundingClientRect().top,
					width: body.clientWidth,
				}),
			);
		} catch {
			/* 隐私模式或空间不足 */
		}
	};
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden) save();
		},
		{ signal },
	);
	window.addEventListener("pagehide", save, { signal });
	return () => {
		controller.abort();
		save();
	};
}
