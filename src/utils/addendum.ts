/** 列表沿用正文开头补写栏的年月，避免维护第二份日期。 */
export function openingAddendumMonth(body: string | undefined): string | undefined {
	const match = body?.match(/^\s*:::addendum\[(\d{4})\s*年\s*(\d{1,2})\s*月补写\]/u);
	if (!match?.[1] || !match[2] || Number(match[2]) < 1 || Number(match[2]) > 12) return;
	return `${match[1]}-${match[2].padStart(2, "0")}`;
}
