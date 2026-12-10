import assert from "node:assert/strict";
import { test } from "node:test";
import { TrailTextureUpload } from "../src/utils/heroTrailTexture.ts";

test("轨迹只上传新增列，回绕、同点数换轮和纹理重建后仍按时间顺序取回每个点", () => {
	const capacity = 8;
	const racers = Array.from({ length: 2 }, () => ({
		tx: new Float32Array(capacity),
		ty: new Float32Array(capacity),
		n: 0,
		head: 0,
	}));
	const texture = new Float32Array(racers.length * capacity * 2);
	const ranges: number[][] = [];
	const uploader = new TrailTextureUpload(capacity, (from, count, rows, points) => {
		ranges.push([from, count]);
		for (let r = 0; r < rows; r++) {
			texture.set(points.subarray(r * count * 2, (r + 1) * count * 2), (r * capacity + from) * 2);
		}
	});
	let point = 0;
	let round = 1;
	const append = (count: number) => {
		for (let i = 0; i < count; i++) {
			point++;
			for (const [r, racer] of racers.entries()) {
				const slot = (racer.head + racer.n) % capacity;
				racer.tx[slot] = point + r * 100;
				racer.ty[slot] = -point;
				if (racer.n < capacity) racer.n++;
				else racer.head = (racer.head + 1) % capacity;
			}
		}
	};
	const sync = (expected: number[][]) => {
		ranges.length = 0;
		uploader.sync(racers, racers.length, round);
		assert.deepEqual(ranges, expected);
		for (const [r, racer] of racers.entries()) {
			for (let k = 0; k < racer.n; k++) {
				const col = (racer.head + k) % capacity;
				const at = (r * capacity + col) * 2;
				const timestamp = point - racer.n + 1 + k;
				assert.equal(texture[at], timestamp + r * 100);
				assert.equal(texture[at + 1], -timestamp);
			}
		}
	};
	append(7);
	uploader.sync(racers, 0, round);
	sync([[0, 7]]);
	append(1);
	sync([[7, 1]]);
	sync([]);
	append(7);
	sync([[0, 7]]);
	append(3);
	sync([
		[7, 1],
		[0, 2],
	]);
	texture.fill(0);
	uploader.reset();
	sync([[0, 8]]);
	round++;
	for (const racer of racers) racer.n = racer.head = 0;
	append(10); // 与上一轮同为 n = 8、head = 2，点的内容已换
	sync([[0, 8]]);
});
