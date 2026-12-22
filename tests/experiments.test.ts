import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { countExperiments } from "../src/utils/experiments.ts";

test("仅统计实际的 <Experiment> 标签，忽略空内容与相似组件名", () => {
	assert.equal(countExperiments(undefined), 0);
	assert.equal(countExperiments("<ExperimentCard />"), 0);
	assert.equal(
		countExperiments('<Experiment id="a">\n  <ArcExperiment />\n</Experiment>\n<Experiment />'),
		2,
	);
});

test("含互动实验的文章与手记能被自动识别", () => {
	const cases = [
		["post/2025-07-13-pytorch-windows.md", 0],
		["post/2025-08-16-probability-statistics.mdx", 2],
		["post/2026-01-25-grpo-qwen-gsm8k.mdx", 1],
		["post/2026-02-21-normalization.mdx", 2],
		["post/2026-04-24-ai-workflow.md", 0],
		["post/2026-08-03-rynnbrain-nav.mdx", 2],
		["post/2026-12-12-arc-agi-3.mdx", 2],
		["note/2023-07-30-merge-sort-lesson.mdx", 1],
		["note/2023-08-06-paddle-dog.mdx", 1],
		["note/2023-10-15-robocup-jinjiang.md", 0],
	] as const;
	for (const [file, expected] of cases) {
		const source = readFileSync(new URL(`../src/content/${file}`, import.meta.url), "utf8");
		assert.equal(countExperiments(source), expected, file);
	}
});
