/**
 * 第 91–95 课（随机过程入门 → 生存分析）数值与内容验证脚本。
 * 运行：node scripts/verify-phase18.mjs
 *
 * 参考值：教材手算数字、独立实现的对照算法、大样本模拟（固定种子）。
 */
import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import ts from "typescript";
import katex from "katex";

let failures = 0;
let checks = 0;
function check(name, condition, detail = "") {
  checks += 1;
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name} ${detail}`);
  }
}
const close = (a, b, tol) => Math.abs(a - b) <= tol;
const fx = (v, d) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase18-"));
const transpiled = new Map();
async function load(relPath) {
  const abs = path.resolve(relPath);
  const outPath = path.join(tmp, abs.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs"));
  if (!transpiled.has(abs)) {
    transpiled.set(abs, outPath);
    let source = fs.readFileSync(abs, "utf8");
    const deps = [];
    source = source.replace(/import\s+type\s+[^;]*;/g, "");
    source = source.replace(/from\s+["'](\.[^"']+)["']/g, (m, spec) => {
      let target = path.resolve(path.dirname(abs), spec);
      if (!fs.existsSync(`${target}.ts`) && fs.existsSync(path.join(target, "index.ts"))) target = path.join(target, "index");
      deps.push(`${target}.ts`);
      return `from "./${`${target}.ts`.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs")}"`;
    });
    for (const dep of deps) if (fs.existsSync(dep)) await load(dep);
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
    fs.writeFileSync(outPath, out);
  }
  return import(pathToFileURL(outPath).href);
}

const base = "features/probability/phase18";
const Rnd = await load("features/probability/phase14/utils/random.ts");
const SP = await load(`${base}/utils/stochastic-process.ts`);
const MC = await load(`${base}/utils/markov-chain.ts`);
const PP = await load(`${base}/utils/poisson-process.ts`);
const Q = await load(`${base}/utils/queueing-theory.ts`);
const SA = await load(`${base}/utils/survival-analysis.ts`);
const L = await load(`${base}/data/index.ts`);

console.log("\n[1] 第 91 课：机器状态随机过程");
{
  const params = { hours: 240, interval: 0.5, initial: 0, change: SP.DEFAULT_CHANGE_PROBS, rule: "memoryless", agingPerHour: 0 };
  check("默认参数合法", SP.validateMachineParams(params).length === 0);
  const { matrix } = SP.completeRows(SP.DEFAULT_CHANGE_PROBS);
  check("补全后每行和 = 1", matrix.every((row) => close(row.reduce((a, b) => a + b, 0), 1, 1e-12)), JSON.stringify(matrix));
  check("对角线：0.90 / 0.50 / 0.40 / 0.50", fx(matrix[0][0], 2) === "0.90" && fx(matrix[1][1], 2) === "0.50" && fx(matrix[2][2], 2) === "0.40" && fx(matrix[3][3], 2) === "0.50");
  const bad = SP.validateMachineParams({ ...params, change: [[0, 0.7, 0.5, 0], ...SP.DEFAULT_CHANGE_PROBS.slice(1)] });
  check("行和超过 1 时报错", bad.length > 0);

  for (const rule of ["memoryless", "aging"]) {
    const rng = Rnd.createRng(12345);
    const p = { ...params, rule, agingPerHour: 0.05 };
    const path1 = SP.simulateMachine(p, rng);
    check(`${rule}：检查次数 = 240/0.5 + 1 = 481`, path1.length === 481);
    check(`${rule}：所有状态都在状态空间 {0,1,2,3} 内`, path1.every((pt) => SP.isMachineState(pt.state)));
    check(`${rule}：时刻 = 步数 × 间隔`, path1.every((pt) => close(pt.time, pt.step * 0.5, 1e-9)));
    const st = SP.machineStats(path1);
    // 独立重新统计
    let changes = 0;
    let failuresN = 0;
    const counts = [0, 0, 0, 0];
    path1.forEach((pt, i) => {
      counts[pt.state] += 1;
      if (i > 0 && pt.state !== path1[i - 1].state) {
        changes += 1;
        if ([0, 3].includes(path1[i - 1].state) && [1, 2].includes(pt.state)) failuresN += 1;
      }
    });
    check(`${rule}：状态计数与独立统计一致`, counts.join() === st.counts.join(), `${counts} vs ${st.counts}`);
    check(`${rule}：状态变化次数一致（${changes}）`, changes === st.changes);
    check(`${rule}：故障次数一致（${failuresN}）`, failuresN === st.failures);
    check(`${rule}：频率之和 = 1`, close(st.frequencies.reduce((a, b) => a + b, 0), 1, 1e-12));
    check(`${rule}：转移次数矩阵总和 = 480`, st.transitions.flat().reduce((a, b) => a + b, 0) === 480);
    const segs = SP.pathSegments(path1, 0.5);
    check(`${rule}：时间轴段数 = 变化次数 + 1`, segs.length === st.changes + 1);
    check(`${rule}：时间轴总长 = 481 × 0.5`, close(segs.reduce((s, g) => s + g.end - g.start, 0), 481 * 0.5, 1e-9));
    check(`${rule}：时间轴每段状态与路径一致`, path1.every((pt) => segs.find((g) => pt.time >= g.start - 1e-9 && pt.time < g.end - 1e-9)?.state === pt.state));
  }

  // 无记忆规则：长期频率应接近转移矩阵的平稳分布
  const rng = Rnd.createRng(7);
  const long = SP.simulateMachine({ ...params, hours: 720, interval: 0.25 }, rng);
  const pi = MC.stationaryDistribution(matrix).pi;
  const st = SP.machineStats(long);
  check("长期频率 ≈ 理论长期比例（误差 < 0.05）", st.frequencies.every((f, i) => Math.abs(f - pi[i]) < 0.05), `${st.frequencies.map((v) => fx(v, 3))} vs ${pi.map((v) => fx(v, 3))}`);

  const aging = SP.nextStateProbs(matrix, 0, "aging", 10, 0.05);
  check("老化规则：连续正常 10 小时，离开概率 ×1.5", close(aging[1], 0.12, 1e-12) && close(aging[2], 0.03, 1e-12) && close(aging[0], 0.85, 1e-12));
  check("老化规则：概率仍在 [0,1] 且和为 1", aging.every((v) => v >= 0 && v <= 1) && close(aging.reduce((a, b) => a + b, 0), 1, 1e-12));
  const extreme = SP.nextStateProbs(matrix, 0, "aging", 1000, 1);
  check("老化系数极大时自动截断到 1", extreme.every((v) => v >= 0 && v <= 1) && close(extreme.reduce((a, b) => a + b, 0), 1, 1e-12));
}

console.log("\n[2] 第 92 课：马尔可夫链");
{
  const P = MC.DEFAULT_P;
  const chk = MC.checkStochastic(P);
  check("默认矩阵每行和 = 1", chk.ok && chk.rowSums.every((s) => close(s, 1, 1e-12)));
  const badChk = MC.checkStochastic([[0.2, 0.6, 0.3], P[1], P[2]]);
  check("第一行和 1.1 时报错", !badChk.ok && badChk.rowOk[0] === false && badChk.errors.length === 1);
  const negChk = MC.checkStochastic([[-0.1, 0.9, 0.2], P[1], P[2]]);
  check("负概率时报错", !negChk.ok);
  const norm = MC.normalizeRows([[2, 6, 2], [0, 0, 0], P[2]]);
  check("归一化：[2,6,2] → [0.2,0.6,0.2]，全 0 行 → 停留", close(norm[0][1], 0.6, 1e-12) && norm[1][1] === 1 && MC.checkStochastic(norm).ok);
  const seq = MC.distributionSequence([1, 0, 0], P, 3);
  check("π₁ = [0.2, 0.6, 0.2]", seq[1].map((v) => fx(v, 4)).join() === "0.2000,0.6000,0.2000");
  check("π₂ = [0.32, 0.36, 0.32]", seq[2].map((v) => fx(v, 4)).join() === "0.3200,0.3600,0.3200", seq[2].join());
  check("π₃ = [0.332, 0.396, 0.272]", seq[3].map((v) => fx(v, 4)).join() === "0.3320,0.3960,0.2720", seq[3].join());
  // 与 P³ 第一行对照
  const P3 = MC.matMul(MC.matMul(P, P), P);
  check("π₃ = P³ 的第一行（矩阵乘法结合律）", P3[0].every((v, j) => close(v, seq[3][j], 1e-12)));
  check("每一步概率之和 = 1", seq.every((v) => close(v.reduce((a, b) => a + b, 0), 1, 1e-12)));
  const st = MC.stationaryDistribution(P);
  check("平稳分布 = [11/34, 27/68, 19/68]", close(st.pi[0], 11 / 34, 1e-10) && close(st.pi[1], 27 / 68, 1e-10) && close(st.pi[2], 19 / 68, 1e-10), st.pi.join());
  check("πP = π", MC.vecMat(st.pi, P).every((v, j) => close(v, st.pi[j], 1e-12)));
  check("默认链：唯一且收敛", st.unique && st.converges);
  const periodic = MC.stationaryDistribution([[0, 1, 0], [0, 0, 1], [1, 0, 0]]);
  check("循环链 A→B→C→A：平稳分布唯一但周期 3、不收敛", periodic.unique && !periodic.converges && close(periodic.pi[0], 1 / 3, 1e-12));
  const absorbing = MC.stationaryDistribution([[1, 0, 0], [0.5, 0, 0.5], [0, 0, 1]]);
  check("两个吸收态：平稳分布不唯一", !absorbing.unique && absorbing.pi === null);
  const oneClosed = MC.stationaryDistribution([[0.5, 0.5, 0], [0, 0.3, 0.7], [0, 0.6, 0.4]]);
  check("一个闭类 {B,C}：A 的长期概率 = 0", oneClosed.unique && oneClosed.pi[0] === 0 && close(oneClosed.pi[1] + oneClosed.pi[2], 1, 1e-12));

  const seq6 = MC.distributionSequence([1, 0, 0], P, 5);
  check("教材表 1：π₄ = [0.3212, 0.3996, 0.2792]，π₅ = [0.3237, 0.3964, 0.2799]", seq6[4].map((v) => fx(v, 4)).join() === "0.3212,0.3996,0.2792" && seq6[5].map((v) => fx(v, 4)).join() === "0.3237,0.3964,0.2799");
  const s2026 = MC.simulateUsers(P, [1, 0, 0], 1000, 2, Rnd.createRng(2026));
  check("教材表 2：种子 2026 的第 2 步人数 = 324 / 345 / 331", s2026.counts[2].join() === "324,345,331");
  const users = 20000;
  const sim = MC.simulateUsers(P, [1, 0, 0], users, 5, Rnd.createRng(2026));
  check("模拟：每一步用户总数守恒", sim.counts.every((c) => c.reduce((a, b) => a + b, 0) === users));
  check("模拟：第 0 步全部在首页", sim.counts[0][0] === users);
  const theory = MC.distributionSequence([1, 0, 0], P, 5);
  let worstZ = 0;
  sim.counts.slice(1).forEach((c, k) => c.forEach((cnt, j) => {
    const p = theory[k + 1][j];
    const se = MC.frequencySE(p, users);
    if (se > 0) worstZ = Math.max(worstZ, Math.abs(cnt / users - p) / se);
  }));
  check(`模拟频率与理论概率的差距 < 4 个标准误（最大 ${fx(worstZ, 2)}）`, worstZ < 4);
  check("标准误 √(0.36×0.64/1000) = 0.0152", fx(MC.frequencySE(0.36, 1000), 4) === "0.0152");
}

console.log("\n[3] 第 93 课：泊松过程");
{
  const e3 = Math.exp(-3);
  check("P(X=0) = e⁻³ = 0.0498", fx(PP.poissonPmf(0, 3), 4) === "0.0498" && close(PP.poissonPmf(0, 3), e3, 1e-15));
  check("P(X=2) = 9e⁻³/2 = 0.2240", fx(PP.poissonPmf(2, 3), 4) === "0.2240" && close(PP.poissonPmf(2, 3), (9 * e3) / 2, 1e-15));
  check("P(X=3) = 27e⁻³/6 = 0.2240", fx(PP.poissonPmf(3, 3), 4) === "0.2240");
  check("P(X=5) = 243e⁻³/120 = 0.1008", fx(PP.poissonPmf(5, 3), 4) === "0.1008" && close(PP.poissonPmf(5, 3), (243 * e3) / 120, 1e-15));
  let s = 0;
  for (let k = 0; k <= 200; k += 1) s += PP.poissonPmf(k, 30);
  check("Poisson(30) 概率总和 = 1", close(s, 1, 1e-12));
  check("大均值不溢出：P(X=500 | m=500) 有限且在 (0,1)", PP.poissonPmf(500, 500) > 0 && PP.poissonPmf(500, 500) < 1);
  check("10 分钟平均来电 = 3 × 10 = 30", PP.meanCount(3, 10) === 30);
  check("30 秒 = 0.5 分钟 → 平均 1.5 个", PP.meanCount(3, PP.toMinutes(30, "second")) === 1.5);
  check("1 小时 = 60 分钟 → 平均 180 个", PP.meanCount(3, PP.toMinutes(1, "hour")) === 180);
  check("P(10 分钟内恰好 30 个) = 0.0726", fx(PP.poissonPmf(30, 30), 4) === "0.0726");

  const rng = Rnd.createRng(99);
  const times = PP.simulateArrivals(3, 2000, rng);
  check("到达时刻递增且在 [0, 2000)", times.every((t, i) => t >= 0 && t < 2000 && (i === 0 || t > times[i - 1])));
  check(`2000 分钟来电数 ≈ 6000（实际 ${times.length}，误差 < 4√6000）`, Math.abs(times.length - 6000) < 4 * Math.sqrt(6000));
  const gaps = PP.interArrivalGaps(times);
  const meanGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  check(`平均等待间隔 ≈ 1/3 分钟（${fx(meanGap, 4)}）`, Math.abs(meanGap - 1 / 3) < 0.02);
  const sdGap = Math.sqrt(gaps.reduce((a, g) => a + (g - meanGap) ** 2, 0) / (gaps.length - 1));
  check(`指数分布：标准差 ≈ 均值（${fx(sdGap, 4)}）`, Math.abs(sdGap - meanGap) < 0.03);
  const fracOver = gaps.filter((g) => g > 0.5).length / gaps.length;
  check(`P(T > 0.5 分钟) ≈ e^{-1.5} = 0.2231（${fx(fracOver, 4)}）`, Math.abs(fracOver - Math.exp(-1.5)) < 0.02);
  const perMin = PP.countsPerWindow(times, 2000, 1);
  check("每分钟计数：区间数 = 2000，总和 = 来电总数", perMin.length === 2000 && perMin.reduce((a, b) => a + b, 0) === times.length);
  const mPer = perMin.reduce((a, b) => a + b, 0) / perMin.length;
  const vPer = perMin.reduce((a, c) => a + (c - mPer) ** 2, 0) / (perMin.length - 1);
  check(`每分钟计数：均值 ≈ 方差 ≈ 3（${fx(mPer, 3)}, ${fx(vPer, 3)}）`, Math.abs(mPer - 3) < 0.15 && Math.abs(vPer - 3) < 0.3);

  const reps = 20000;
  const freq = PP.repeatedCounts(3, 1, reps, Rnd.createRng(5));
  check("重复实验：频数总和 = 重复次数", freq.reduce((a, b) => a + b, 0) === reps);
  let worst = 0;
  for (let k = 0; k <= 8; k += 1) {
    const p = PP.poissonPmf(k, 3);
    const z = Math.abs((freq[k] ?? 0) / reps - p) / Math.sqrt((p * (1 - p)) / reps);
    worst = Math.max(worst, z);
  }
  check(`重复实验频率 ≈ Poisson(3)（最大偏差 ${fx(worst, 2)} 个标准误）`, worst < 4.5);
  const freq2 = PP.repeatedCounts(3, 0.5, reps, Rnd.createRng(6));
  const p1 = PP.poissonPmf(1, 1.5);
  check(`30 秒区间：P(X=1) ≈ Poisson(1.5) = ${fx(p1, 4)}`, Math.abs(freq2[1] / reps - p1) < 4 * Math.sqrt((p1 * (1 - p1)) / reps));
  check("参数校验：负到达率报错", PP.validatePoissonParams({ rate: -1, total: 10, reps: 100, window: 1, k: 2 }).length > 0);
}

console.log("\n[4] 第 94 课：排队论");
{
  const m = Q.mm1(8, 10);
  check("ρ = 8/10 = 0.8", close(m.rho, 0.8, 1e-12));
  check("L = 0.8/0.2 = 4", close(m.L, 4, 1e-12));
  check("Lq = 0.64/0.2 = 3.2", close(m.Lq, 3.2, 1e-12));
  check("W = 1/(10−8) = 0.5 小时 = 30 分钟", close(m.W, 0.5, 1e-12) && close(Q.toMinutes(m.W), 30, 1e-9));
  check("Wq = 0.8/2 = 0.4 小时 = 24 分钟", close(m.Wq, 0.4, 1e-12) && close(Q.toMinutes(m.Wq), 24, 1e-9));
  check("利特尔公式 L = λW、Lq = λWq", close(m.L, 8 * m.W, 1e-12) && close(m.Lq, 8 * m.Wq, 1e-12));
  check("W = Wq + 1/μ", close(m.W, m.Wq + 0.1, 1e-12));
  check("λ = μ 时判定不稳定", Q.mm1(10, 10).stable === false);
  check("λ > μ 时判定不稳定", Q.mm1(12, 10).stable === false);
  check("M/M/1 稳态分布总和 = 1", close(Array.from({ length: 400 }, (_, n) => Q.mm1Pn(n, 8, 10)).reduce((a, b) => a + b, 0), 1, 1e-12));
  const c1 = Q.mmc(8, 10, 1);
  check("M/M/c 在 c=1 时退化为 M/M/1", ["L", "Lq", "W", "Wq", "P0"].every((k) => close(c1[k], m[k], 1e-12)));
  const c2 = Q.mmc(8, 10, 2);
  // 手算：a = 0.8，ρ = 0.4，P0 = 1/(1 + 0.8 + 0.64/(2×0.6)) = 3/7，Lq = P0·a²·ρ/(2!(1−ρ)²) = 0.1524
  check("M/M/2：P0 = 3/7", close(c2.P0, 3 / 7, 1e-12));
  check("M/M/2：Lq = 0.1524，Wq = 1.143 分钟", fx(c2.Lq, 4) === "0.1524" && fx(Q.toMinutes(c2.Wq), 3) === "1.143", `${c2.Lq} ${Q.toMinutes(c2.Wq)}`);
  check("M/M/2：L = Lq + a = 0.9524", close(c2.L, c2.Lq + 0.8, 1e-12));
  const wrong = Q.mm1(8, 20);
  check("多窗口不能套 M/M/1（把 2 个窗口当成 μ=20 的单窗口，Wq 不同）", !close(wrong.Wq, c2.Wq, 1e-4), `${wrong.Wq} vs ${c2.Wq}`);
  check("M/M/2 在 λ=20、μ=10 时不稳定（ρ=1）", Q.mmc(20, 10, 2).stable === false);
  check("M/M/3：λ=25, μ=10 稳定（ρ=0.833）", Q.mmc(25, 10, 3).stable && close(Q.mmc(25, 10, 3).rho, 25 / 30, 1e-12));
  check("参数校验：μ ≤ 0 报错", Q.validateRates(8, 0).length > 0);

  // 长时间模拟应接近 M/M/1 与 M/M/2 理论值
  const input = Q.generateCustomers(8, 10, 10000, Rnd.createRng(31));
  check(`生成顾客数 ≈ λT = 80000（${input.length}）`, Math.abs(input.length - 80000) < 4 * Math.sqrt(80000));
  for (const [c, th] of [[1, m], [2, c2]]) {
    const cus = Q.runQueue(input, c);
    check(`c=${c}：先到先服务，开始时间 ≥ 到达时间`, cus.every((x) => x.start >= x.arrival - 1e-12 && close(x.end - x.start, x.service, 1e-12)));
    let overlap = false;
    for (let s = 0; s < c; s += 1) {
      const mine = cus.filter((x) => x.server === s);
      for (let i = 1; i < mine.length; i += 1) if (mine[i].start < mine[i - 1].end - 1e-12) overlap = true;
    }
    check(`c=${c}：同一窗口不会同时服务两人`, !overlap);
    const sm = Q.summarize(cus, c, 10000);
    check(`c=${c}：模拟平均等待 ≈ 理论 Wq（${fx(Q.toMinutes(sm.avgWait), 2)} vs ${fx(Q.toMinutes(th.Wq), 2)} 分钟）`, Math.abs(sm.avgWait - th.Wq) / th.Wq < 0.12);
    check(`c=${c}：模拟平均排队人数 ≈ 理论 Lq（${fx(sm.avgQueue, 3)} vs ${fx(th.Lq, 3)}）`, Math.abs(sm.avgQueue - th.Lq) / th.Lq < 0.12);
    check(`c=${c}：利用率 ≈ ρ（${fx(sm.utilization, 3)} vs ${fx(th.rho, 3)}）`, Math.abs(sm.utilization - th.rho) < 0.02);
  }
  const small = Q.runQueue([{ arrival: 0, service: 1 }, { arrival: 0.5, service: 1 }, { arrival: 0.6, service: 0.2 }], 1);
  check("手算小例子：等待 0 / 0.5 / 1.4", small.map((x) => fx(x.wait, 1)).join() === "0.0,0.5,1.4");
  const snap = Q.snapshotAt(small, 1.2);
  check("t=1.2：排队 1 人、服务中 1 人、完成 1 人", snap.queue.length === 1 && snap.serving.length === 1 && snap.done === 1);
  const sum3 = Q.summarize(small, 1, 3);
  check("小例子：时间平均排队人数 = (0.5+1.4)/3", close(sum3.avgQueue, 1.9 / 3, 1e-12));
}

console.log("\n[5] 第 95 课：Kaplan–Meier");
{
  const km = SA.kaplanMeier(SA.SAMPLE_RECORDS);
  check("总数 6、故障 4、删失 2", km.total === 6 && km.events === 4 && km.censored === 2);
  check("风险集 n = 6,5,4,3,2,1", km.rows.map((r) => r.atRisk).join() === "6,5,4,3,2,1");
  check("故障 d = 1,1,0,1,0,1；删失 c = 0,0,1,0,1,0", km.rows.map((r) => r.events).join() === "1,1,0,1,0,1" && km.rows.map((r) => r.censored).join() === "0,0,1,0,1,0");
  check("Ŝ = 0.8333, 0.6667, 0.6667, 0.4444, 0.4444, 0", km.rows.map((r) => fx(r.survival, 4)).join() === "0.8333,0.6667,0.6667,0.4444,0.4444,0.0000");
  check("Ŝ(250) = 5/6 × 4/5 × 2/3 = 4/9", close(km.rows[3].survival, 4 / 9, 1e-12));
  check("中位生存时间 = 250 小时", km.median === 250);
  check("Ŝ(100) = 0.8333（右连续）、Ŝ(99) = 1", close(SA.survivalAt(km, 100), 5 / 6, 1e-12) && SA.survivalAt(km, 99) === 1);
  check("Ŝ(220) = 0.6667（删失处不下降）", close(SA.survivalAt(km, 220), 2 / 3, 1e-12));
  check("错误做法：把删失当故障 Ŝ(250) = 2/6", close(SA.naiveAllEvents(SA.SAMPLE_RECORDS, 250), 2 / 6, 1e-12));

  const censoredEnd = SA.kaplanMeier([...SA.SAMPLE_RECORDS.slice(0, 2), { id: "X", time: 400, event: false }, { id: "Y", time: 400, event: false }]);
  check("末尾删失：曲线停在 0.5 而非 0", fx(censoredEnd.steps.at(-1).survival, 4) === "0.5000");
  check("末尾删失：Ŝ(500) 超出观察范围 → 无法估计", SA.survivalAt(censoredEnd, 500) === null);
  const neverHalf = SA.kaplanMeier([{ id: "a", time: 100, event: true }, { id: "b", time: 200, event: false }, { id: "c", time: 300, event: false }]);
  check("Ŝ 未降到 0.5：中位生存时间 = null（不可估计）", neverHalf.median === null && close(neverHalf.steps.at(-1).survival, 2 / 3, 1e-12));
  const tie = SA.kaplanMeier([{ id: "a", time: 100, event: true }, { id: "b", time: 100, event: false }, { id: "c", time: 200, event: true }, { id: "d", time: 300, event: true }]);
  check("同时刻故障与删失：删失计入该时刻风险集 n=4，Ŝ(100)=3/4", tie.rows[0].atRisk === 4 && close(tie.rows[0].survival, 0.75, 1e-12));
  check("同时刻之后风险集 n=2，Ŝ(200)=3/4×1/2", tie.rows[1].atRisk === 2 && close(tie.rows[1].survival, 0.375, 1e-12));
  const tied2 = SA.kaplanMeier([{ id: "a", time: 50, event: true }, { id: "b", time: 50, event: true }, { id: "c", time: 80, event: true }, { id: "d", time: 90, event: false }]);
  check("同时刻 2 个故障：d=2，Ŝ(50)=1−2/4=0.5，中位 = 50", tied2.rows[0].events === 2 && close(tied2.rows[0].survival, 0.5, 1e-12) && tied2.median === 50);

  const csv = SA.parseCsv("编号,时间,是否故障\nA,100,1\nB,150,是\nC,200,否\nD,abc,1\nE,300,maybe");
  check("CSV：识别 3 行、报告 2 个错误、跳过表头", csv.records.length === 3 && csv.errors.length === 2 && csv.records[2].event === false);
  const round = SA.parseCsv(SA.toCsv(SA.SAMPLE_RECORDS));
  check("CSV 导出再导入保持一致", JSON.stringify(round.records) === JSON.stringify(SA.SAMPLE_RECORDS));

  // 独立实现（逐条记录，按“故障在前、删失在后”排序）对照大样本
  const sim = SA.simulateMachines(300, 1.5, 400, 500, Rnd.createRng(11));
  const kmSim = SA.kaplanMeier(sim);
  const sorted = [...sim].sort((a, b) => a.time - b.time || Number(b.event) - Number(a.event));
  let n = sorted.length;
  let S = 1;
  const ref = new Map();
  for (let i = 0; i < sorted.length; ) {
    const t = sorted[i].time;
    let d = 0;
    let c = 0;
    while (i < sorted.length && sorted[i].time === t) {
      if (sorted[i].event) d += 1;
      else c += 1;
      i += 1;
    }
    S *= 1 - d / n;
    ref.set(t, S);
    n -= d + c;
  }
  check("大样本：与独立实现的 KM 完全一致", kmSim.rows.every((r) => close(r.survival, ref.get(r.time), 1e-12)));
  check("大样本：风险集逐行 = 上一行风险集 − 上一行故障 − 上一行删失", kmSim.rows.every((r, i) => i === 0 ? r.atRisk === 300 : r.atRisk === kmSim.rows[i - 1].atRisk - kmSim.rows[i - 1].events - kmSim.rows[i - 1].censored));
  check("Ŝ 单调不增且在 [0,1]", kmSim.steps.every((s, i) => s.survival >= 0 && s.survival <= 1 && (i === 0 || s.survival <= kmSim.steps[i - 1].survival + 1e-15)));
  const t100 = SA.survivalAt(kmSim, 100);
  const true100 = SA.weibullSurvival(100, 1.5, 400);
  check(`KM 接近真实生存函数：Ŝ(100) ${fx(t100, 3)} vs ${fx(true100, 3)}`, Math.abs(t100 - true100) < 0.06);
}

console.log("\n[6] 课程内容（KaTeX、练习题）");
{
  const lessons = L.phase18Lessons;
  check("共 5 课：91–95", lessons.map((l) => l.id).join() === "91,92,93,94,95");
  let texErrors = 0;
  const tryTex = (src, where) => {
    try {
      katex.renderToString(src, { throwOnError: true });
    } catch (e) {
      texErrors += 1;
      console.log(`    KaTeX 错误 @ ${where}: ${src} → ${e.message}`);
    }
  };
  const scanInline = (text, where) => {
    const parts = String(text).split("$");
    if (parts.length % 2 === 0) {
      texErrors += 1;
      console.log(`    $ 不成对 @ ${where}: ${text}`);
    }
    parts.forEach((p, i) => i % 2 === 1 && tryTex(p, where));
  };
  const walk = (obj, where) => {
    if (typeof obj === "string") scanInline(obj, where);
    else if (Array.isArray(obj)) obj.forEach((v, i) => walk(v, `${where}[${i}]`));
    else if (obj && typeof obj === "object") {
      for (const [k, v] of Object.entries(obj)) {
        if (k === "latex" || k === "substitution" || k === "tex" || (k === "formulas" && where.endsWith("summary")) || k === "symbol") {
          (Array.isArray(v) ? v : [v]).forEach((s) => tryTex(s, `${where}.${k}`));
        } else {
          walk(v, `${where}.${k}`);
        }
      }
    }
  };
  for (const l of lessons) {
    walk(l, `lesson${l.id}`);
    check(`第 ${l.id} 课：3 道练习`, l.exercises.length === 3);
    check(`第 ${l.id} 课：有问题分析、实际应用`, l.problemAnalysis.length > 0 && l.applications.length > 0);
    for (const ex of l.exercises) {
      const opt = ex.options[ex.correctIndex];
      check(`第 ${l.id} 课 ${ex.id}：正确选项含 "${ex.verify.display}"`, opt && opt.text.includes(ex.verify.display), opt?.text);
    }
  }
  check("KaTeX 全部可解析", texErrors === 0, `errors=${texErrors}`);
  const ex = Object.fromEntries(lessons.flatMap((l) => l.exercises.map((e) => [e.id, e.verify.expected])));
  check("e91-2：0.9 × 0.9 = 0.81", close(ex["e91-2"], 0.81, 1e-9));
  check("e91-3：24 / 0.5 + 1 = 49", ex["e91-3"] === 49);
  check("e92-2：π₂(B) = 0.36", close(ex["e92-2"], MC.distributionSequence([1, 0, 0], MC.DEFAULT_P, 2)[2][1], 1e-9));
  check("e92-3：π₁ 从 B 出发 = 0.4（进入购物车）", close(ex["e92-3"], MC.DEFAULT_P[1][2], 1e-9));
  check("e93-1：P(X=0 | λ=2) = e⁻²", close(ex["e93-1"], PP.poissonPmf(0, 2), 1e-4));
  check("e93-2：2 分钟均值 = 3×2", ex["e93-2"] === PP.meanCount(3, 2));
  check("e93-3：P(T>1) = e⁻³", close(ex["e93-3"], PP.exponentialSurvival(1, 3), 1e-4));
  check("e94-1：ρ = 6/8", close(ex["e94-1"], 0.75, 1e-9));
  check("e94-2：Wq = ρ/(μ−λ) = 0.75/2 小时 = 22.5 分钟", close(ex["e94-2"], Q.toMinutes(Q.mm1(6, 8).Wq), 1e-9));
  check("e94-3：L = ρ/(1−ρ) = 9（λ=9, μ=10）", close(ex["e94-3"], Q.mm1(9, 10).L, 1e-9));
  // 教材数字表与程序计算对照
  const l93 = lessons.find((l) => l.id === 93);
  const t93 = l93.data.tables[0].rows;
  check("第 93 课表 1：P(X=k) 与累计概率", t93.slice(0, 7).every((row, k) => row[3] === fx(PP.poissonPmf(k, 3), 4) && row[4] === fx(PP.poissonCdf(k, 3), 4)), JSON.stringify(t93.slice(0, 7).map((r) => [r[3], r[4]])));
  check("第 93 课表 1：P(X≥7) = 0.0335", t93[7][3] === fx(1 - PP.poissonCdf(6, 3), 4));
  const l94 = lessons.find((l) => l.id === 94);
  const t94 = l94.data.tables[0].rows.slice(0, 4);
  check("第 94 课表 1：各 λ 下的 L、Lq、W、Wq", t94.every((row) => {
    const mm = Q.mm1(Number(row[0]), 10);
    const n = (v) => String(Number(v.toFixed(2)));
    return n(mm.L) === row[2] && n(mm.Lq) === row[3] && n(Q.toMinutes(mm.W)) === row[4] && n(Q.toMinutes(mm.Wq)) === row[5];
  }), JSON.stringify(t94));
  const t94b = l94.data.tables[1].rows;
  const mm2 = Q.mmc(8, 10, 2);
  const wrongMM = Q.mm1(8, 20);
  check("第 94 课表 2：M/M/2 与“错误做法”数值", t94b[1][3] === fx(mm2.Lq, 3) && t94b[1][4] === fx(Q.toMinutes(mm2.Wq), 2) && t94b[1][5] === fx(Q.toMinutes(mm2.W), 2) && t94b[2][3] === fx(wrongMM.Lq, 3) && t94b[2][4] === fx(Q.toMinutes(wrongMM.Wq), 2));
  const l95 = lessons.find((l) => l.id === 95);
  const t95 = l95.data.tables[1].rows;
  const km95 = SA.kaplanMeier(SA.SAMPLE_RECORDS);
  check("第 95 课表 2：风险集、故障、Ŝ 与程序一致", t95.every((row, i) => Number(row[1]) === km95.rows[i].atRisk && Number(row[2]) === km95.rows[i].events && row[5] === (km95.rows[i].survival === 0 ? "0" : fx(km95.rows[i].survival, 4))));
  check("e95-2：Ŝ(30) = 4/5 × 2/3 = 0.5333", close(ex["e95-2"], SA.kaplanMeier([{ id: "1", time: 10, event: true }, { id: "2", time: 20, event: false }, { id: "3", time: 30, event: true }, { id: "4", time: 40, event: false }, { id: "5", time: 50, event: false }]).rows[2].survival, 1e-9));
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
process.exit(failures > 0 ? 1 : 0);
