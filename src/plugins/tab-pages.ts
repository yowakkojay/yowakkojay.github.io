import { readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import type { AstroIntegration } from "astro";
import { menuLinks, siteConfig } from "../site.config";

// 只打包已发布的五个栏目入口。把各页相似的页头排在一起，方便 gzip 复用。
export const tabPages: AstroIntegration = {
	name: "tab-pages",
	hooks: {
		"astro:build:done": async ({ dir, pages }) => {
			const published = new Set(
				pages.map(({ pathname }) => new URL(pathname, siteConfig.url).pathname),
			);
			const headers: Record<string, string> = {};
			const bodies: Record<string, string> = {};
			for (const { path } of menuLinks) {
				if (!published.has(path)) continue;
				const url = new URL(`.${path}index.html`, dir);
				const html = await readFile(url, "utf8");
				const split = html.indexOf("<main");
				if (split < 0) continue;
				headers[path] = html.slice(0, split);
				bodies[path] = html.slice(split);
			}
			const bundle = gzipSync(JSON.stringify({ headers, bodies }), { level: 9 });
			await writeFile(new URL("tab-pages.bin", dir), bundle);
		},
	},
};
