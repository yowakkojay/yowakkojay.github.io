import type { AstroExpressiveCodeOptions } from "astro-expressive-code";
import type { SiteConfig } from "@/types";

export const siteConfig: SiteConfig = {
	// ! Please remember to replace the following site property with your own domain, used in astro.config.ts
	url: "https://yowakkojay.com",
	/*
		- Used to construct the meta title property found in src/components/BaseHead.astro L:11
		- The webmanifest name found in astro.config.ts L:42
		- The link value found in src/components/layout/Header.astro L:35
		- In the footer found in src/components/layout/Footer.astro L:12
	*/
	title: "Yowakko Jay",
	// Used as both a meta property (src/components/BaseHead.astro L:31 + L:49) & the generated satori png (src/pages/OG-image/[slug].png.ts)
	author: "Yowakko Jay",
	// Used as the default description meta property and webmanifest description
	description: "郁二杰的博客 · AI / 深度学习",
	// HTML lang property, found in src/layouts/Base.astro L:18 & astro.config.ts L:48
	lang: "zh-CN",
	// Meta property, found in src/components/BaseHead.astro L:42
	ogLocale: "zh_CN",
	// Date.prototype.toLocaleDateString() parameters, found in src/utils/date.ts.
	date: {
		locale: "zh-CN",
		options: {
			timeZone: "Asia/Shanghai",
			day: "numeric",
			month: "long",
			year: "numeric",
		},
	},
};

// Primary navigation links.
export const menuLinks: { path: string; title: string; icon: string }[] = [
	{
		path: "/",
		title: "首页",
		icon: "mdi:home-outline",
	},
	{
		path: "/posts/",
		title: "博客",
		icon: "mdi:book-open-page-variant-outline",
	},
	{
		path: "/categories/",
		title: "专题",
		icon: "mdi:view-grid-outline",
	},
	{
		path: "/notes/",
		title: "手记",
		icon: "mdi:notebook-outline",
	},
	{
		path: "/lab/",
		title: "实验室",
		icon: "mdi:flask-outline",
	},
	{
		path: "/about/",
		title: "关于",
		icon: "mdi:account-circle-outline",
	},
];

export const navGlassBlur = { min: 2, max: 14 };

// https://expressive-code.com/reference/configuration/
export const expressiveCodeOptions: AstroExpressiveCodeOptions = {
	styleOverrides: {
		borderRadius: "4px",
		codeFontFamily:
			'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
		codeFontSize: "0.875rem",
		codeLineHeight: "1.7142857rem",
		codePaddingInline: "1rem",
		frames: {
			frameBoxShadowCssValue: "none",
		},
		uiLineHeight: "inherit",
	},
	themeCssSelector(theme, { styleVariants }) {
		// If one dark and one light theme are available
		// generate theme CSS selectors compatible with cactus-theme dark mode switch
		if (styleVariants.length >= 2) {
			const baseTheme = styleVariants[0]?.theme;
			const altTheme = styleVariants.find((v) => v.theme.type !== baseTheme?.type)?.theme;
			if (theme === baseTheme || theme === altTheme) return `[data-theme='${theme.type}']`;
		}
		// return default selector
		return `[data-theme="${theme.name}"]`;
	},
	// One dark, one light theme => https://expressive-code.com/guides/themes/#available-themes
	themes: ["dracula", "github-light"],
	useThemedScrollbars: false,
};
