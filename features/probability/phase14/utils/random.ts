/**
 * 第 71—75 课共用的随机数工具。
 * 渲染期只用 createRng(seed) 保证服务端 / 客户端一致；
 * 新种子只在用户事件里通过 randomSeed() 生成（优先使用 crypto 真随机源）。
 */
export type Rng = () => number;

/** mulberry32：32 位状态的伪随机数发生器，输出 [0,1) 均匀分布 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 生成新的随机种子：浏览器有 crypto 时使用硬件熵源 */
export function randomSeed(): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0];
  }
  return Math.floor(Math.random() * 4294967295);
}

/** [lo, hi] 内的随机整数 */
export function randomInt(lo: number, hi: number, rng: Rng): number {
  const a = Math.ceil(Math.min(lo, hi));
  const b = Math.floor(Math.max(lo, hi));
  return a + Math.floor(rng() * (b - a + 1));
}

/** Box–Muller 标准正态 */
export function standardNormal(rng: Rng): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function normal(mu: number, sigma: number, rng: Rng): number {
  return mu + Math.max(0, sigma) * standardNormal(rng);
}

/**
 * 从 {0,…,N−1} 中无放回随机抽取 k 个下标（Floyd 算法），
 * 每个 k 元子集被抽中的概率相同。返回升序数组。
 */
export function sampleIndices(N: number, k: number, rng: Rng): number[] {
  const total = Math.max(0, Math.floor(N));
  const count = Math.max(0, Math.min(total, Math.floor(k)));
  const chosen = new Set<number>();
  for (let j = total - count; j < total; j += 1) {
    const t = randomInt(0, j, rng);
    chosen.add(chosen.has(t) ? j : t);
  }
  return [...chosen].sort((a, b) => a - b);
}
