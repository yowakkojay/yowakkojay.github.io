import { descentDiagram } from "@/utils/descentDiagram";

// 保留原插图的地址，和文中的交互图共用同一组曲线。
export function GET() {
	return new Response(descentDiagram(true), {
		headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
	});
}
