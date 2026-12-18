/**
 * 第 94 课：排队论。
 * 单位约定：λ（每小时到达人数）、μ（每个窗口每小时服务人数）、时间均以小时计，界面再换算成分钟。
 * - M/M/1：单窗口闭式公式；
 * - M/M/c：Erlang C 公式（多窗口不能套用 M/M/1 公式）；
 * - 离散事件模拟：先到先服务，c 个窗口，顾客到达时选最早空闲的窗口。
 */
import type { Rng } from "../../phase14/utils/random";
import { factorial, sampleExponential } from "./poisson-process";

export interface QueueMetrics {
  stable: boolean;
  /** 每个窗口的利用率 ρ = λ / (cμ) */
  rho: number;
  /** 系统平均顾客数 L */
  L: number;
  /** 平均排队人数 Lq */
  Lq: number;
  /** 系统平均逗留时间 W（小时） */
  W: number;
  /** 平均排队等待时间 Wq（小时） */
  Wq: number;
  /** 系统空闲概率 P0 */
  P0: number;
  /** 到达顾客需要排队的概率 */
  Pwait: number;
}

const UNSTABLE = (rho: number): QueueMetrics => ({ stable: false, rho, L: NaN, Lq: NaN, W: NaN, Wq: NaN, P0: NaN, Pwait: 1 });

export function validateRates(lambda: number, mu: number, c = 1): string[] {
  const errors: string[] = [];
  if (!(lambda > 0) || !Number.isFinite(lambda)) errors.push("到达率 λ 必须是大于 0 的数");
  if (!(mu > 0) || !Number.isFinite(mu)) errors.push("服务率 μ 必须是大于 0 的数");
  if (!Number.isInteger(c) || c < 1 || c > 10) errors.push("窗口数量必须是 1～10 的整数");
  return errors;
}

/** M/M/1：L = ρ/(1−ρ)，Lq = ρ²/(1−ρ)，W = 1/(μ−λ)，Wq = ρ/(μ−λ) */
export function mm1(lambda: number, mu: number): QueueMetrics {
  const rho = lambda / mu;
  if (!(lambda > 0 && mu > 0) || rho >= 1) return UNSTABLE(rho);
  return {
    stable: true,
    rho,
    L: rho / (1 - rho),
    Lq: (rho * rho) / (1 - rho),
    W: 1 / (mu - lambda),
    Wq: rho / (mu - lambda),
    P0: 1 - rho,
    Pwait: rho,
  };
}

/** M/M/1 稳态下系统中恰有 n 人的概率 (1−ρ)ρ^n */
export function mm1Pn(n: number, lambda: number, mu: number): number {
  const rho = lambda / mu;
  if (rho >= 1 || n < 0) return NaN;
  return (1 - rho) * rho ** n;
}

/**
 * M/M/c（Erlang C）：a = λ/μ，ρ = a/c
 * P0 = [ Σ_{n=0}^{c−1} aⁿ/n! + a^c / (c!(1−ρ)) ]⁻¹
 * Pwait = a^c/(c!(1−ρ)) · P0，Lq = Pwait · ρ/(1−ρ)，Wq = Lq/λ，W = Wq + 1/μ，L = λW
 */
export function mmc(lambda: number, mu: number, c: number): QueueMetrics {
  const a = lambda / mu;
  const rho = a / c;
  if (!(lambda > 0 && mu > 0) || c < 1 || rho >= 1) return UNSTABLE(rho);
  let sum = 0;
  for (let n = 0; n < c; n += 1) sum += a ** n / factorial(n);
  const tail = a ** c / (factorial(c) * (1 - rho));
  const P0 = 1 / (sum + tail);
  const Pwait = tail * P0;
  const Lq = (Pwait * rho) / (1 - rho);
  const Wq = Lq / lambda;
  const W = Wq + 1 / mu;
  return { stable: true, rho, L: lambda * W, Lq, W, Wq, P0, Pwait };
}

export interface Customer {
  id: number;
  arrival: number;
  service: number;
  start: number;
  end: number;
  server: number;
  wait: number;
}

/** 生成到达时刻和服务时长（与窗口数无关，便于用同一批顾客比较 1/2/3 个窗口） */
export function generateCustomers(lambda: number, mu: number, hours: number, rng: Rng, maxCustomers = 200000): { arrival: number; service: number }[] {
  const list: { arrival: number; service: number }[] = [];
  let t = sampleExponential(lambda, rng);
  while (t < hours && list.length < maxCustomers) {
    list.push({ arrival: t, service: sampleExponential(mu, rng) });
    t += sampleExponential(lambda, rng);
  }
  return list;
}

/** 先到先服务、c 个窗口的排队过程 */
export function runQueue(input: readonly { arrival: number; service: number }[], c: number): Customer[] {
  const free = new Array(c).fill(0);
  return input.map((cu, id) => {
    let server = 0;
    for (let s = 1; s < c; s += 1) if (free[s] < free[server]) server = s;
    const start = Math.max(cu.arrival, free[server]);
    const end = start + cu.service;
    free[server] = end;
    return { id: id + 1, arrival: cu.arrival, service: cu.service, start, end, server, wait: start - cu.arrival };
  });
}

export interface QueueSnapshot {
  queue: Customer[];
  serving: Customer[];
  done: number;
  arrived: number;
}

/** 时刻 t 的系统状态 */
export function snapshotAt(customers: readonly Customer[], t: number): QueueSnapshot {
  const queue: Customer[] = [];
  const serving: Customer[] = [];
  let done = 0;
  let arrived = 0;
  customers.forEach((cu) => {
    if (cu.arrival > t) return;
    arrived += 1;
    if (cu.end <= t) done += 1;
    else if (cu.start <= t) serving.push(cu);
    else queue.push(cu);
  });
  return { queue, serving, done, arrived };
}

export interface SimSummary {
  arrived: number;
  /** 在 [0, T] 内完成服务的人数 */
  completed: number;
  /** 在 [0, T] 内开始服务的顾客的平均等待（小时） */
  avgWait: number;
  maxWait: number;
  /** 时间平均排队人数（[0, T]） */
  avgQueue: number;
  /** 时间平均系统人数（[0, T]） */
  avgInSystem: number;
  /** 窗口利用率 = 忙碌窗口时间 / (c·T) */
  utilization: number;
  /** 观察结束时仍在排队的人数 */
  queueAtEnd: number;
}

/** 积分 ∫_0^T f(t) dt，其中 f 是由 +1/−1 事件构成的阶梯函数 */
function timeAverage(events: { t: number; d: number }[], T: number): number {
  const sorted = events.filter((e) => e.t <= T).sort((x, y) => x.t - y.t || x.d - y.d);
  let level = 0;
  let last = 0;
  let area = 0;
  sorted.forEach((e) => {
    area += level * (e.t - last);
    level += e.d;
    last = e.t;
  });
  area += level * (T - last);
  return T > 0 ? area / T : 0;
}

export function summarize(customers: readonly Customer[], c: number, T: number): SimSummary {
  const startedInT = customers.filter((cu) => cu.start <= T);
  const waits = startedInT.map((cu) => cu.wait);
  const qEvents: { t: number; d: number }[] = [];
  const sEvents: { t: number; d: number }[] = [];
  let busy = 0;
  customers.forEach((cu) => {
    qEvents.push({ t: cu.arrival, d: 1 }, { t: cu.start, d: -1 });
    sEvents.push({ t: cu.arrival, d: 1 }, { t: cu.end, d: -1 });
    busy += Math.max(0, Math.min(cu.end, T) - Math.min(cu.start, T));
  });
  return {
    arrived: customers.filter((cu) => cu.arrival <= T).length,
    completed: customers.filter((cu) => cu.end <= T).length,
    avgWait: waits.length ? waits.reduce((s, w) => s + w, 0) / waits.length : 0,
    maxWait: waits.length ? Math.max(...waits) : 0,
    avgQueue: timeAverage(qEvents, T),
    avgInSystem: timeAverage(sEvents, T),
    utilization: T > 0 ? busy / (c * T) : 0,
    queueAtEnd: customers.filter((cu) => cu.arrival <= T && cu.start > T).length,
  };
}

export const toMinutes = (hours: number) => hours * 60;
