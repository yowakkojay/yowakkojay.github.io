const experimentTag = /<Experiment\b/g;

/** 统计正文中内嵌的 <Experiment> 块数量，避免在列表里手工维护标记。 */
export function countExperiments(body: string | undefined): number {
	return body ? (body.match(experimentTag)?.length ?? 0) : 0;
}
