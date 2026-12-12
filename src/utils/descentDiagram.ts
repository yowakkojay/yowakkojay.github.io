import { initialSteps, plotPoints, surfaces } from "./normalization";

export function descentDiagram(standalone = false) {
	const palette = standalone
		? "color:#252c31;--paper:#fafafa;--ink:#bb2942;background:#fafafa;"
		: "";
	const plots = surfaces
		.map((surface, i) => {
			const points = plotPoints(surface, initialSteps);
			const start = points[0];
			const end = points[initialSteps];
			if (!start || !end) throw new Error("Incomplete gradient descent path");
			const ratio = Math.sqrt(surface.a / surface.b);
			const contours = [16, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 208]
				.map((radius) => `<ellipse cx="158" cy="132" rx="${radius}" ry="${radius * ratio}"/>`)
				.join("");
			return `<g transform="translate(${i * 332} 0)">
			<text x="158" y="24" text-anchor="middle" font-size="21" font-weight="600" fill="currentColor">${surface.label}</text>
			<svg y="38" width="316" height="264" viewBox="0 0 316 264" overflow="hidden" data-plot="${i}">
				<rect width="316" height="264" rx="6" fill="currentColor" opacity=".025"/>
				<g fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.3">${contours}</g>
				<path d="M0 132H316 M158 0V264" stroke="currentColor" stroke-opacity=".4" stroke-dasharray="3 5"/>
				<circle cx="158" cy="132" r="8" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".8"/>
				<polyline fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" points="${points.map((p) => `${p.cx},${p.cy}`).join(" ")}"/>
				<circle cx="${start.cx}" cy="${start.cy}" r="6" stroke="var(--ink)" stroke-width="2.5" fill="var(--paper)"/>
				<circle data-end="" cx="${end.cx}" cy="${end.cy}" r="6" fill="var(--ink)"/>
			</svg>
		</g>`;
		})
		.join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" width="1296" height="620" viewBox="0 0 648 310" role="img" aria-label="左图沿狭长的等高线左右折返，右图径直走向中心。空心点为起点，实心点为当前位置。" style="${palette}font-family:system-ui,sans-serif">
		${plots}
	</svg>`;
}
