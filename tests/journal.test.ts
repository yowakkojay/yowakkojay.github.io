import assert from "node:assert/strict";
import { test } from "node:test";
import { groupNotes, type NoteKind } from "../src/utils/journal.ts";

const entry = (id: number, kind: NoteKind) => ({ id, data: { kind } });

test("手记按类型分组后沿用原来的时间顺序，统计包含后续页的条目", () => {
	const entries = Array.from({ length: 15 }, (_, i) => entry(i, i % 5 === 0 ? "essay" : "short"));
	const { all, short, essay, counts } = groupNotes(entries);
	assert.deepEqual(all, entries);
	assert.deepEqual(
		essay.map((note) => note.id),
		[0, 5, 10],
	);
	assert.deepEqual(
		short.slice(10).map((note) => note.id),
		[13, 14],
	);
	assert.deepEqual(counts, { all: 15, short: 12, essay: 3 });
});

test("只有短笔记时，随笔列表仍然可用", () => {
	const archive = groupNotes([entry(1, "short")]);
	assert.deepEqual(archive.essay, []);
	assert.deepEqual(archive.counts, { all: 1, short: 1, essay: 0 });
});
