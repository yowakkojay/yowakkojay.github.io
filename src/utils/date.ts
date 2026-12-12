import type { CollectionEntry } from "astro:content";
import { siteConfig } from "@/site.config";

const numericDate = new Intl.DateTimeFormat("sv-SE", {
	timeZone: siteConfig.date.options.timeZone,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});

/** 对齐笔记本页眉与归档日期，按站点时区而非构建机时区分年。 */
export const notebookDate = (date: Date) => numericDate.format(date).replaceAll("-", ".");

export function getFormattedDate(
	date: Date | undefined,
	options?: Intl.DateTimeFormatOptions,
): string {
	if (date === undefined) {
		return "Invalid Date";
	}

	return new Intl.DateTimeFormat(siteConfig.date.locale, {
		...(siteConfig.date.options as Intl.DateTimeFormatOptions),
		...options,
	}).format(date);
}

export function collectionDateSort(
	a: CollectionEntry<"post" | "note">,
	b: CollectionEntry<"post" | "note">,
) {
	return b.data.publishDate.getTime() - a.data.publishDate.getTime();
}
