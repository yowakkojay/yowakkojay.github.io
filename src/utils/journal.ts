export const noteKinds = ["short", "essay"] as const;
export type NoteKind = (typeof noteKinds)[number];
export const noteSections = {
	all: { label: "全部", slug: "" },
	short: { label: "短笔记", slug: "short" },
	essay: { label: "随笔", slug: "essays" },
} as const;

export const journalDescription = "记下做过的事，也写写后来才想明白的事。";

// 列表先按发布时间排序，再分组。各栏目单独分页，计数始终覆盖整个栏目。
export function groupNotes<T extends { data: { kind: NoteKind } }>(all: T[]) {
	const short = all.filter((note) => note.data.kind === "short");
	const essay = all.filter((note) => note.data.kind === "essay");
	return {
		all,
		short,
		essay,
		counts: { all: all.length, short: short.length, essay: essay.length },
	};
}
