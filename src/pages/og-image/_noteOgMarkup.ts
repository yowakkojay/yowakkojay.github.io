import { readFileSync } from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import satori from "satori";
import { html } from "satori-html";
import sharp from "sharp";
import { siteConfig } from "@/site.config";

const font = readFileSync("src/assets/noto-sans-sc-regular.otf");
const mono = readFileSync("src/assets/roboto-mono-regular.ttf");

// 仅在构建时读取这篇笔记选中的本地原图，避免把素材目录里的其他图片一并发布。
export function noteImagePath(filePath: string | undefined) {
	if (!filePath) throw new Error("Missing short note path");
	const { frontmatter } = parseFrontmatter(readFileSync(filePath, "utf8"));
	const src = frontmatter.previewImage?.src;
	if (typeof src !== "string") throw new Error(`Missing preview image in ${filePath}`);
	return path.resolve(path.dirname(filePath), src);
}

export async function renderNoteOgImage(title: string, date: string, imagePath: string) {
	const image = sharp(imagePath).rotate();
	const { width, height } = await image.metadata();
	const ranking =
		path.basename(imagePath) === "arc-agi-3-kaggle.jpg" && width === 966 && height === 552;
	// Remove only the screenshot's site navigation and search chrome. The
	// explanation, column headings, rank, team, medal and score remain intact.
	if (ranking) image.extract({ left: 0, top: 180, width: 966, height: 372 });
	const { data, info } = await image
		.resize(ranking ? 1104 : 680, ranking ? 365 : 486, { fit: "inside" })
		.png()
		.toBuffer({ resolveWithObject: true });
	const imageLeft = ranking
		? Math.round((1200 - info.width) / 2)
		: 476 + Math.round((680 - info.width) / 2);
	const imageTop = ranking
		? 164 + Math.round((365 - info.height) / 2)
		: 38 + Math.round((486 - info.height) / 2);
	const fontSize = ranking ? 38 : title.length > 45 ? 33 : title.length > 32 ? 39 : 45;
	const markup = html`<div style="display:flex;position:relative;width:1200px;height:630px;flex-shrink:0;background:#1d1f21;color:#c9cacc;font-family:'Noto Sans SC';">
		<div style="display:flex;position:absolute;left:44px;top:38px;flex-direction:column;width:${ranking ? 1112 : 390}px;">
			<div style="display:flex;flex-shrink:0;height:29px;font-family:'Roboto Mono';font-size:19px;color:#a3aaa8;">${date} · 短笔记</div>
			<div style="display:flex;margin-top:${ranking ? 12 : 34}px;font-size:${fontSize}px;line-height:1.4;color:#f1f1f1;">${title}</div>
		</div>
		<div style="display:flex;position:absolute;left:44px;top:551px;width:1112px;height:77px;border-top:2px solid #2bbc89;align-items:center;justify-content:space-between;">
			<div style="display:flex;font-size:25px;color:#f1f1f1;">${siteConfig.title}</div>
			<div style="display:flex;font-family:'Roboto Mono';font-size:18px;">${new URL(siteConfig.url).hostname}</div>
		</div>
	</div>`;
	const svg = await satori(markup, {
		width: 1200,
		height: 630,
		fonts: [
			{ name: "Noto Sans SC", data: font, weight: 400, style: "normal" },
			{ name: "Roboto Mono", data: mono, weight: 400, style: "normal" },
		],
	});
	return sharp(Buffer.from(svg))
		.composite([{ input: data, left: imageLeft, top: imageTop }])
		.png()
		.toBuffer();
}
