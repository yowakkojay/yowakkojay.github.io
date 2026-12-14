import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openingAddendumMonth } from "../src/utils/addendum.ts";

test("补记月份仅从正文开头的有效补写栏提取", () => {
	assert.equal(openingAddendumMonth("\n:::addendum[2026 年 2 月补写]\n正文"), "2026-02");
	assert.equal(openingAddendumMonth("旧正文\n:::addendum[2026 年 12 月补写]"), undefined);
	assert.equal(openingAddendumMonth(":::addendum[2026 年 13 月补写]"), undefined);
	assert.equal(openingAddendumMonth(undefined), undefined);
});

test("四篇比赛手记沿用原始补写日期", () => {
	for (const file of [
		"2023-07-30-merge-sort-lesson.mdx",
		"2023-08-06-paddle-dog.mdx",
		"2023-10-15-robocup-jinjiang.md",
		"2024-08-22-smart-car.md",
	]) {
		const source = readFileSync(new URL(`../src/content/note/${file}`, import.meta.url), "utf8");
		const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/u, "");
		assert.equal(openingAddendumMonth(body), "2026-12", file);
	}
});
