// Hero 画布里同场"赛跑"的几种梯度下降方案。
//
// 更新式都是教科书里的标准写法，只有学习率 η 的单位换成了"画布像素 / 步"
// （模拟时钟每秒迭代 60 步，倍速只改变真实时间里每秒走多少步），数值是为了让六种
// 方案在十几秒内把各自的脾气表现出来而调的，并不代表真实训练里的取值。

export interface Vec2 {
	x: number;
	y: number;
}

/** 优化器状态：参数 θ、动量 v、一阶矩 m、梯度平方的累积 s、步数 t */
export interface OptState extends Vec2 {
	vx: number;
	vy: number;
	mx: number;
	my: number;
	sx: number;
	sy: number;
	t: number;
}

export type GradFn = (x: number, y: number, out: Vec2) => void;

/** 走一步：g 是已经算好的 ∇L(θ)，把状态推进到下一步（Nesterov 需要自己再取一次梯度） */
export type OptStep = (s: OptState, grad: GradFn, g: Vec2) => void;

export interface Optimizer {
	id: string;
	name: string;
	/** 更新式，等宽字体展示；每一步（状态的更新、参数的更新）各占一行 */
	rule: readonly string[];
	/** 一句话说明它"看起来"是什么脾气 */
	note: string;
	step: OptStep;
}

const EPS = 1e-10;

export const HERO_OPTIMIZERS: readonly Optimizer[] = [
	{
		id: "sgd",
		name: "SGD",
		rule: ["θ ← θ − η·∇L(θ)"],
		note: "只看当前梯度：最稳，也最慢",
		step: (s, _grad, g) => {
			s.x -= 200 * g.x;
			s.y -= 200 * g.y;
		},
	},
	{
		id: "momentum",
		name: "Momentum",
		rule: ["v ← β·v − η·∇L(θ)", "θ ← θ + v"],
		note: "攒着速度冲下去，越过谷底再荡回来",
		step: (s, _grad, g) => {
			s.vx = 0.95 * s.vx - 60 * g.x;
			s.vy = 0.95 * s.vy - 60 * g.y;
			s.x += s.vx;
			s.y += s.vy;
		},
	},
	{
		id: "nesterov",
		name: "Nesterov",
		rule: ["v ← β·v − η·∇L(θ + β·v)", "θ ← θ + v"],
		note: "先按速度探头、再迈步：比动量更急",
		step: (s, grad, g) => {
			grad(s.x + 0.95 * s.vx, s.y + 0.95 * s.vy, g);
			s.vx = 0.95 * s.vx - 60 * g.x;
			s.vy = 0.95 * s.vy - 60 * g.y;
			s.x += s.vx;
			s.y += s.vy;
		},
	},
	{
		id: "adagrad",
		name: "AdaGrad",
		rule: ["s ← s + ∇L²", "θ ← θ − η·∇L / (√s + ε)"],
		note: "步子越走越小，很快停在半路",
		step: (s, _grad, g) => {
			s.sx += g.x * g.x;
			s.sy += g.y * g.y;
			s.x -= (6 * g.x) / (Math.sqrt(s.sx) + EPS);
			s.y -= (6 * g.y) / (Math.sqrt(s.sy) + EPS);
		},
	},
	{
		id: "rmsprop",
		name: "RMSProp",
		rule: ["s ← ρ·s + (1−ρ)·∇L²", "θ ← θ − η·∇L / (√s + ε)"],
		note: "按近期梯度调步长，贴着谷底抖动",
		step: (s, _grad, g) => {
			s.sx = 0.9 * s.sx + 0.1 * g.x * g.x;
			s.sy = 0.9 * s.sy + 0.1 * g.y * g.y;
			s.x -= (1.4 * g.x) / (Math.sqrt(s.sx) + EPS);
			s.y -= (1.4 * g.y) / (Math.sqrt(s.sy) + EPS);
		},
	},
	{
		id: "adam",
		name: "Adam",
		rule: ["m ← β₁·m + (1−β₁)·∇L", "s ← β₂·s + (1−β₂)·∇L²", "θ ← θ − η·m̂ / (√ŝ + ε)"],
		note: "动量加自适应：又快又顺",
		step: (s, _grad, g) => {
			s.t++;
			s.mx = 0.9 * s.mx + 0.1 * g.x;
			s.my = 0.9 * s.my + 0.1 * g.y;
			s.sx = 0.999 * s.sx + 0.001 * g.x * g.x;
			s.sy = 0.999 * s.sy + 0.001 * g.y * g.y;
			const mh = 1 - 0.9 ** s.t;
			const sh = 1 - 0.999 ** s.t;
			s.x -= (1.6 * (s.mx / mh)) / (Math.sqrt(s.sx / sh) + EPS);
			s.y -= (1.6 * (s.my / mh)) / (Math.sqrt(s.sy / sh) + EPS);
		},
	},
];

export const HERO_DEFAULT_OPTIMIZER = "momentum";
