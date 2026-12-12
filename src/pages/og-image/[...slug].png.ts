import type { APIContext, InferGetStaticPropsType } from "astro";
import { getAllNotes } from "@/data/note";
import { getAllPosts } from "@/data/post";
import { getFormattedDate } from "@/utils/date";
import { readCache, writeToCache } from "./_cacheUtil";
import { noteImagePath, renderNoteOgImage } from "./_noteOgMarkup";
import { renderOgImage } from "./_ogMarkup";

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export async function GET(context: APIContext) {
	const { pubDate, title } = context.props as Props;
	if ("previewImage" in context.props && context.props.previewImage) {
		const date = getFormattedDate(pubDate);
		const png = await renderNoteOgImage(title, date, context.props.previewImage);
		return new Response(new Uint8Array(png), {
			headers: {
				"Content-Type": "image/png",
				"Cache-Control": "public, max-age=31536000, immutable",
			},
		});
	}

	// check the og-image cache
	let pngBuffer = readCache(title, pubDate);
	if (!pngBuffer) {
		console.info(`Generating new OG image for: ${title}`);
		const postDate = getFormattedDate(pubDate, {
			month: "long",
			weekday: "long",
		});
		pngBuffer = await renderOgImage(title, postDate);
		writeToCache(title, pubDate, pngBuffer);
	}

	return new Response(new Uint8Array(pngBuffer), {
		headers: {
			"Cache-Control": "public, max-age=31536000, immutable",
			"Content-Type": "image/png",
		},
	});
}

export async function getStaticPaths() {
	const [posts, notes] = await Promise.all([getAllPosts(), getAllNotes()]);
	return [
		...posts
			.filter(({ data }) => !data.ogImage)
			.map(({ id, data }) => ({
				params: { slug: id },
				props: { pubDate: data.updatedDate ?? data.publishDate, title: data.title },
			})),
		...notes.map(({ id, data, filePath }) => ({
			params: { slug: `notes/${id}` },
			props: {
				pubDate: data.publishDate,
				title: data.title,
				previewImage:
					data.kind === "short" && data.previewImage ? noteImagePath(filePath) : undefined,
			},
		})),
	];
}
