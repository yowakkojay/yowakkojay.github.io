import { descentDiagram } from "@/utils/descentDiagram";

// 文章里的静态插图与实验室共用同一组曲线。
export function GET() {
	return new Response(descentDiagram(true), {
		headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
	});
}
