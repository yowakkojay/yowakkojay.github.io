interface ReadingStep {
	id: string;
	label: string;
	question: string;
}

interface CategoryInfo {
	name: string;
	description: string;
	steps: ReadingStep[];
}

const categories: Record<string, CategoryInfo> = {
	math: {
		name: "数学基础",
		description: "从微积分和概率论出发，推导模型里常用的数学概念。",
		steps: [
			{
				id: "2025-08-16-probability-statistics",
				label: "概率与统计",
				question: "从条件概率到中心极限定理，怎样描述随机变量和它们的分布？",
			},
		],
	},
	"deep-learning": {
		name: "深度学习",
		description: "从模型的基础组件读到大模型训练和具身智能。",
		steps: [
			{
				id: "2026-02-21-normalization",
				label: "基础组件",
				question: "BN、LN 和 RMSNorm 分别沿哪些维度计算统计量？",
			},
			{
				id: "2026-01-25-grpo-qwen-gsm8k",
				label: "大模型后训练",
				question: "同一道数学题采样多次，怎样用这一组答案训练模型？",
			},
			{
				id: "2026-08-03-rynnbrain-nav",
				label: "具身智能",
				question: "模型怎样把一句导航指令和眼前的画面对上？",
			},
		],
	},
	engineering: {
		name: "工程实践",
		description: "从搭建开发环境到组织智能体工作流，记录工具怎么用、问题怎么查。",
		steps: [
			{
				id: "2025-07-13-pytorch-windows",
				label: "环境搭建",
				question: "在 Windows 上，怎样让 PyTorch 用上显卡？",
			},
			{
				id: "2026-04-24-ai-workflow",
				label: "自动化工作流",
				question: "把 Golutra、OpenClaw 和飞书连起来后，哪些环节可以交给智能体？",
			},
			{
				id: "2026-12-12-arc-agi-3",
				label: "智能体实验",
				question: "同一关游戏，为什么一次只用 6 步，另一次却走了 39 步？",
			},
		],
	},
};

export function getCategoryInfo(slug: string): CategoryInfo {
	return (
		categories[slug] ?? { name: slug, description: `「${slug}」相关的文章与实践记录。`, steps: [] }
	);
}

// 专题页和文末推荐使用同一个顺序。只从已发布的文章里匹配，未编排的文章按原顺序追加。
export function readingPath<T extends { id: string; data: { category?: string | undefined } }>(
	slug: string,
	posts: T[],
) {
	const remaining = new Map(posts.filter((p) => p.data.category === slug).map((p) => [p.id, p]));
	const ordered: { post: T; step?: ReadingStep }[] = [];
	for (const step of getCategoryInfo(slug).steps) {
		const post = remaining.get(step.id);
		if (!post) continue;
		ordered.push({ post, step });
		remaining.delete(step.id);
	}
	for (const post of remaining.values()) ordered.push({ post });
	return ordered;
}
