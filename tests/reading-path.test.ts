import assert from "node:assert/strict";
import { test } from "node:test";
import { readingPath } from "../src/data/categories.ts";

const entry = (id: string, category = "deep-learning") => ({ id, data: { category } });

test("专题只从传入的文章生成顺序，跳过缺失步骤，未编排文章在末尾保持原顺序", () => {
	const posts = [
		entry("recent"),
		entry("2026-08-03-rynnbrain-nav"),
		entry("other", "math"),
		entry("2026-02-21-normalization"),
		entry("earlier"),
	];
	const path = readingPath("deep-learning", posts);
	assert.deepEqual(
		path.map(({ post }) => post.id),
		["2026-02-21-normalization", "2026-08-03-rynnbrain-nav", "recent", "earlier"],
	);
	assert.deepEqual(
		path.map(({ step }) => Boolean(step)),
		[true, true, false, false],
	);
});

test("新专题无需配置阅读顺序，重复条目只出现一次", () => {
	const post = entry("new", "new-subject");
	assert.deepEqual(readingPath("new-subject", [post, post]), [{ post }]);
	assert.deepEqual(readingPath("unknown", [post]), []);
});
