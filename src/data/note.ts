import { getCollection } from "astro:content";
import { collectionDateSort } from "@/utils/date";
import { groupNotes } from "@/utils/journal";
import { isPublished } from "@/utils/publication";

export async function getAllNotes() {
	const notes = await getCollection(
		"note",
		({ data }) => !import.meta.env.PROD || isPublished(data),
	);
	return notes.sort(collectionDateSort);
}

export const notesPerPage = 10;

export async function getNoteArchive() {
	return groupNotes(await getAllNotes());
}
