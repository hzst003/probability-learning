/**
 * 第 96–100 课（贝叶斯推断 → 真实生产数据分析）数值与内容验证脚本。
 * 运行：node scripts/verify-phase19.mjs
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
const pct = (v, d = 2) => `${fx(v * 100, d)}%`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase19-"));
const transpiled = new Map();
async function load(relPath) {
  const abs = path.resolve(relPath);
  const outPath = path.join(tmp, abs.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs"));
  if (!transpiled.has(abs)) {
    transpiled.set(abs, outPath);
    let source = fs.readFileSync(abs, "utf8");
    const deps = [];
    source = source.replace(/import\s+type\s+[^;]*;/g, "");
    source = source.replace(/,?\s*type\s+\w+\s*(?=[,}])/g, "");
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

const base = "features/probability/phase19";
const Rnd = await load("features/probability/phase14/utils/random.ts");
const SA = await load("features/probability/phase18/utils/survival-analysis.ts");
const B = await load(`${base}/utils/bayesian-inference.ts`);
const E = await load(`${base}/utils/information-entropy.ts`);
const R = await load(`${base}/utils/production-risk.ts`);
const F = await load(`${base}/utils/failure-prediction.ts`);
const D = await load(`${base}/utils/production-data.ts`);
const C = await load(`${base}/utils/csv.ts`);
const L = await load(`${base}/data/index.ts`);
const lessons = L.phase19Lessons;
const lesson = (id) => lessons.find((l) => l.id === id);

console.log("\n[1] 第 96 课：贝叶斯推断");
{
  const p = B.DEFAULT_TEST;
  check("默认参数 20% / 85% / 10%", p.prior === 0.2 && p.sensitivity === 0.85 && p.falsePositive === 0.1);
  const pos = B.bayesUpdate(p, "positive");
  check("P(+) = 0.17 + 0.08 = 0.25", close(pos.evidence, 0.25, 1e-12));
  check("P(F|+) = 0.17/0.25 = 0.68", close(pos.posterior, 0.68, 1e-12));
  const neg = B.bayesUpdate(p, "negative");
  check("P(F|−) = 0.03/0.75 = 0.04", close(neg.posterior, 0.04, 1e-12));
  check("四格联合概率之和 = 1", close(Object.values(pos.table).reduce((a, b) => a + b, 0), 1, 1e-12));
  check("全概率：P(F) = P(F|+)P(+) + P(F|−)P(−)", close(pos.posterior * pos.evidence + neg.posterior * neg.evidence, 0.2, 1e-12));
  check("报警中误报占 32%", close(pos.falseAlarmShare, 0.32, 1e-12));
  check("参数校验：灵敏度 1.2 报错", B.validateTestParams({ ...p, sensitivity: 1.2 }).length === 1);
  check("证据概率为 0 时后验为 NaN", Number.isNaN(B.posteriorOf({ prior: 0, sensitivity: 1, falsePositive: 0 }, "positive")));

  const t1 = lesson(96).data.tables[0].rows;
  check("第 96 课表 1：1000 件 = 170/30/80/720", t1[0][1] === String(1000 * pos.table.faultPos) && t1[0][2] === String(Math.round(1000 * pos.table.faultNeg)) && t1[1][1] === String(Math.round(1000 * pos.table.normalPos)) && t1[1][2] === String(Math.round(1000 * pos.table.normalNeg)));
  const t2 = lesson(96).data.tables[1].rows;
  check("第 96 课表 2：不同先验的 P(+)、P(F|+)、误报占比", t2.every((row) => {
    const prior = Number(row[0].replace("%", "")) / 100;
    const b = B.bayesUpdate({ ...p, prior }, "positive");
    return row[1] === fx(b.evidence, 4) && row[2] === fx(b.posterior, 4) && row[3] === pct(b.falseAlarmShare);
  }), JSON.stringify(t2));
  const seqInd = B.sequentialPosterior(p, ["positive", "positive"], 0);
  const seqDep = B.sequentialPosterior(p, ["positive", "positive"], 0.6);
  const seqCopy = B.sequentialPosterior(p, ["positive", "positive"], 1);
  check("两次独立报警：0.578/0.61 = 0.9475", fx(seqInd[2].posterior, 4) === "0.9475" && close(seqInd[2].posterior, 0.578 / 0.61, 1e-12));
  check("同一设备 c=0.6：0.1598/0.2110 = 0.7573", fx(seqDep[2].posterior, 4) === "0.7573");
  check("完全复制 c=1：第二次没有新信息，仍为 0.68", close(seqCopy[2].posterior, 0.68, 1e-12));
  check("对照曲线 naive 始终是条件独立的结果", close(seqDep[2].naive, seqInd[2].posterior, 1e-12));
  check("c=1 时结果不一致的序列不可能出现 → NaN", Number.isNaN(B.sequentialPosterior(p, ["positive", "negative"], 1)[2].posterior));
  const t3 = lesson(96).data.tables[2].rows;
  check("第 96 课表 3：后验 0.6800 / 0.9475 / 0.7573 / 0.6800", t3[0][2] === fx(pos.posterior, 4) && t3[1][2] === fx(seqInd[2].posterior, 4) && t3[2][2] === fx(seqDep[2].posterior, 4) && t3[3][2] === fx(seqCopy[2].posterior, 4));
  // 递推形式与批量形式一致（条件独立时：后验作为下一次的先验）
  const seq5 = ["positive", "negative", "positive", "positive", "negative"];
  let prior = p.prior;
  const rec = [prior];
  for (const r of seq5) {
    prior = B.posteriorOf({ ...p, prior }, r);
    rec.push(prior);
  }
  check("条件独立：逐次“后验当先验”与整体似然一致", B.sequentialPosterior(p, seq5, 0).every((s, i) => close(s.posterior, rec[i], 1e-12)));
  // 模拟：依赖模型下，两次都报警的产品中真正故障的比例 ≈ 0.7573
  const rng = Rnd.createRng(96);
  let both = 0;
  let bothF = 0;
  for (let i = 0; i < 200000; i += 1) {
    const s = B.simulateInspections(p, 2, 0.6, rng);
    if (s.results[0] === "positive" && s.results[1] === "positive") {
      both += 1;
      if (s.faulty) bothF += 1;
    }
  }
  const freq = bothF / both;
  check(`模拟（c=0.6）：两次报警中真正故障的频率 ${fx(freq, 4)} ≈ 0.7573`, Math.abs(freq - seqDep[2].posterior) < 4 * Math.sqrt((0.7573 * 0.2427) / both));
  check(`模拟：P(两次报警) ≈ 0.2110（${fx(both / 200000, 4)}）`, Math.abs(both / 200000 - 0.211) < 0.004);
  const curve = B.posteriorVsPrior(p, 11);
  check("后验-先验曲线：端点 0 和 1，单调递增", curve[0].pos === 0 && close(curve[10].pos, 1, 1e-12) && curve.every((c, i) => i === 0 || c.pos >= curve[i - 1].pos));
}

console.log("\n[2] 第 97 课：信息熵");
{
  check("H([0.5,0.5]) = 1 bit", close(E.entropy([0.5, 0.5]), 1, 1e-15));
  check("H([1,0]) = 0（0·log0 = 0）", E.entropy([1, 0]) === 0);
  check("H([0.25]*4) = 2 = log₂4", close(E.entropy([0.25, 0.25, 0.25, 0.25]), 2, 1e-15) && E.maxEntropy(4) === 2);
  check("自信息：p=0.5 → 1 bit，p=0 → ∞", E.selfInformation(0.5) === 1 && E.selfInformation(0) === Infinity);
  const t1 = lesson(97).data.tables[0].rows;
  const dists1 = [[0.5, 0.5], [0.9, 0.1], [0.98, 0.02]];
  check("第 97 课表 1：各项贡献与熵", dists1.every((d, i) => t1[i][1] === fx(E.entropyTerm(d[0]), 4) && t1[i][2] === fx(E.entropyTerm(d[1]), 4) && t1[i][3] === fx(E.entropy(d), 4)), JSON.stringify(t1));
  const t2 = lesson(97).data.tables[1].rows;
  const dists2 = [[0.7, 0.2, 0.1], [0.25, 0.25, 0.25, 0.25], [0.4, 0.3, 0.2, 0.1], [0.9, 0.1 / 3, 0.1 / 3, 0.1 / 3]];
  check("第 97 课表 2：H、Hmax、H/Hmax", dists2.every((d, i) => t2[i][1] === fx(E.entropy(d), 4) && t2[i][2] === fx(E.maxEntropy(d.length), 4) && Number(t2[i][3].replace("%", "")) === Number(fx((E.entropy(d) / E.maxEntropy(d.length)) * 100, 1))), JSON.stringify(t2));
  const curve = E.entropyCurve([0.5, 0.5], 0, 101);
  check("二元熵曲线：最大值在 p=0.5 且为 1", curve.reduce((m, c) => (c.h > m.h ? c : m)).x === 0.5 && close(curve[50].h, 1, 1e-12));
  check("二元熵对称 H(p) = H(1−p)", [0.1, 0.2, 0.37].every((q) => close(E.binaryEntropy(q), E.binaryEntropy(1 - q), 1e-12)));
  const sc = E.setComponent([0.4, 0.3, 0.2, 0.1], 0, 0.7);
  check("setComponent：其余按比例 0.15/0.1/0.05，和为 1", close(sc[1], 0.15, 1e-12) && close(sc[2], 0.1, 1e-12) && close(sc.reduce((a, b) => a + b, 0), 1, 1e-12));
  check("setComponent：其余全 0 时均分", E.setComponent([1, 0, 0], 0, 0.4).slice(1).every((v) => close(v, 0.3, 1e-12)));
  check("校验：和 ≠ 1 报错，负数报错", E.validateDistribution([0.5, 0.6]).length === 1 && E.validateDistribution([1.2, -0.2]).length > 0);
  check("normalize([2,6,2]) = [0.2,0.6,0.2]", E.normalize([2, 6, 2]).every((v, i) => close(v, [0.2, 0.6, 0.2][i], 1e-12)));
  for (const d of [[0.4, 0.3, 0.2, 0.1], [0.7, 0.2, 0.1], [0.98, 0.02], [0.25, 0.25, 0.25, 0.25]]) {
    const h = E.huffman(d);
    const H = E.entropy(d);
    check(`霍夫曼 [${d}]：H ≤ L < H+1（L=${fx(h.average, 3)}，H=${fx(H, 3)}）`, h.average >= H - 1e-12 && h.average < H + 1);
    const prefixFree = h.codes.every((a, i) => h.codes.every((b, j) => i === j || !b.startsWith(a)));
    check(`霍夫曼 [${d}]：前缀码`, prefixFree);
  }
  check("霍夫曼 [0.4,0.3,0.2,0.1]：L = 1.9", close(E.huffman([0.4, 0.3, 0.2, 0.1]).average, 1.9, 1e-12));
  const counts = E.sampleCounts([0.7, 0.2, 0.1], 100000, Rnd.createRng(97));
  const fr = E.frequencies(counts);
  check(`抽样频率 ≈ 概率（${fr.map((v) => fx(v, 3))}），经验熵 ≈ 1.1568`, close(fr[0], 0.7, 0.01) && close(E.entropy(fr), 1.1568, 0.01));
  const parsed = E.parseDistributionCsv(C.csvLines("结果,概率\n一等品,70\n二等品,20\n次品,10\n坏行,abc").map(C.splitCsvLine));
  check("CSV：跳过表头、识别 3 行、报告 1 个错误", parsed.labels.length === 3 && parsed.errors.length === 1 && close(E.normalize(parsed.values)[0], 0.7, 1e-12));
}

console.log("\n[3] 第 98 课：生产风险模拟");
{
  const p = R.DEFAULT_RISK;
  check("默认参数合法", R.validateRiskParams(p).length === 0);
  check("参数校验：概率 1.5、天数 0 报错", R.validateRiskParams({ ...p, pRaw: 1.5, days: 0 }).length === 2);
  const th = R.riskTheory(p);
  check("一天至少一次故障 = 1 − 0.99¹⁶ = 14.85%", pct(th.pFailureDay) === "14.85%");
  check("平均故障次数 = 0.16", close(th.expFailures, 0.16, 1e-12));
  check(`平均停机 = 0.32 小时（${fx(th.expDowntime, 6)}）`, fx(th.expDowntime, 2) === "0.32");
  check("平均缺陷率 = 0.05×0.06 + 0.95×0.02 = 2.2%", close(th.pDefectAvg, 0.022, 1e-12));
  check("P(报废|缺陷) = 0.3 + 0.7×0.1 = 0.37", close(th.pScrapGivenDefect, 0.37, 1e-12));
  check("P(任一风险) = 1 − 0.95×0.99¹⁶ = 19.11%，不是 19.85%", pct(th.pAnyEventDay) === "19.11%" && pct(th.naiveSum) === "19.85%");
  const t1 = lesson(98).data.tables[0].rows;
  check("第 98 课表 1：实际产量 980、缺陷 21.56、返工 15.09、报废 7.98", t1[3][2] === `${fx(th.expProduced, 0)} 件` && t1[5][2] === `${fx(th.expDefects, 2)} / ${fx(th.expReworked, 2)} / ${fx(th.expScrapped, 2)} 件`, `${th.expProduced} ${th.expDefects}`);
  check(`第 98 课表 1：每天风险损失 ${fx(th.expDailyRiskLoss, 1)} 元`, t1[6][2] === `${fx(th.expDailyRiskLoss, 1)} 元`);
  check("第 98 课表 2：每小时 10% 时 1 − 0.9¹⁶ = 81.47%", lesson(98).data.tables[1].rows[1][2] === pct(1 - 0.9 ** 16));
  // 二项抽样器：均值与方差
  const rng = Rnd.createRng(98);
  const xs = Array.from({ length: 20000 }, () => R.binomialSample(1000, 0.02, rng));
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  const v = xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1);
  check(`二项抽样 Bin(1000, 0.02)：均值 ${fx(m, 3)} ≈ 20，方差 ${fx(v, 2)} ≈ 19.6`, Math.abs(m - 20) < 0.15 && Math.abs(v - 19.6) < 1);
  const ys = Array.from({ length: 20000 }, () => R.binomialSample(16, 0.7, rng));
  check("二项抽样 p > 0.5 的对称处理：均值 ≈ 11.2", Math.abs(ys.reduce((a, b) => a + b, 0) / ys.length - 11.2) < 0.05);
  check("二项 pmf 求和 = 1", close(Array.from({ length: 17 }, (_, k) => R.binomialPmf(k, 16, 0.01)).reduce((a, b) => a + b, 0), 1, 1e-12));
  // 单日记录的守恒关系
  const rows = R.simulatePeriod({ ...p, days: 365 }, Rnd.createRng(1));
  check("每天：合格 + 报废 = 实际产量；返工 ≤ 缺陷", rows.every((r) => r.good + r.scrapped === r.produced && r.reworked <= r.defects && r.scrapped <= r.defects));
  check("每天：停机 = min(故障×2, 16)；风险损失 = 四项之和", rows.every((r) => r.downtime === Math.min(16, r.failures * 2) && close(r.riskLoss, r.repairCost + r.reworkCost + r.scrapCost + r.downtimeCost, 1e-9)));
  const sm = R.summarize(p, rows);
  check("汇总：合格总数 = 各天之和", sm.good === rows.reduce((s, r) => s + r.good, 0));
  // 长期模拟 ≈ 理论
  const big = R.summarize(p, R.simulatePeriod({ ...p, days: 20000 }, Rnd.createRng(2)));
  check(`长期：缺陷率 ${pct(big.defectRate, 3)} ≈ 2.2%`, Math.abs(big.defectRate - th.pDefectAvg) < 0.0005);
  check(`长期：原料异常日缺陷率 ${pct(big.defectRateRaw, 2)} ≈ 6%，正常日 ${pct(big.defectRateNormal, 2)} ≈ 2%`, Math.abs(big.defectRateRaw - 0.06) < 0.002 && Math.abs(big.defectRateNormal - 0.02) < 0.0005);
  check(`长期：每天风险损失 ${fx(big.riskLoss / big.days, 1)} ≈ ${fx(th.expDailyRiskLoss, 1)}`, Math.abs(big.riskLoss / big.days - th.expDailyRiskLoss) / th.expDailyRiskLoss < 0.03);
  check(`长期：有故障天数比例 ${fx(big.failureDays / big.days, 4)} ≈ 0.1485`, Math.abs(big.failureDays / big.days - th.pFailureDay) < 0.01);
  const reps = R.repeatPeriods(p, 400, Rnd.createRng(3));
  const mean = reps.reduce((a, b) => a + b, 0) / reps.length;
  check(`重复 400 个周期：平均总损失 ${fx(mean, 0)} ≈ 30 × 每日期望`, Math.abs(mean - 30 * th.expDailyRiskLoss) / (30 * th.expDailyRiskLoss) < 0.05);
  check("分位数：q=0.5 为中位数，q=0/1 为极值", R.quantile([3, 1, 2], 0.5) === 2 && R.quantile([3, 1, 2], 0) === 1 && R.quantile([3, 1, 2], 1) === 3);
  const h = R.histogram(reps, 20);
  check("直方图：计数总和 = 样本数", h.reduce((s, b) => s + b.count, 0) === reps.length);
  check("CSV 导出：表头与每行列数一致", R.dayRowsToCsv(rows).every((r) => r.length === R.DAY_CSV_HEADERS.length));
}

console.log("\n[4] 第 99 课：设备故障预测");
{
  const recs = [
    { id: "A", time: 400, event: true },
    { id: "B", time: 600, event: true },
    { id: "C", time: 800, event: false },
    { id: "D", time: 900, event: true },
    { id: "E", time: 1000, event: false },
    { id: "F", time: 1200, event: false },
  ];
  const ex = F.fitExponential(recs);
  check("指数：λ̂ = 3/4900 = 0.000612，MTTF = 1633.3", close(ex.rate, 3 / 4900, 1e-15) && fx(ex.mean, 1) === "1633.3");
  const wb = F.fitWeibull(recs);
  check(`威布尔：k̂ = 2.192，η̂ = 1185.8（${fx(wb.shape, 4)}, ${fx(wb.scale, 2)}）`, fx(wb.shape, 3) === "2.192" && fx(wb.scale, 1) === "1185.8");
  // 极大似然：在估计值附近对数似然最大
  const ll = F.weibullLogLik(recs, wb.shape, wb.scale);
  check("威布尔：估计值处对数似然大于邻近点", [[1.02, 1], [0.98, 1], [1, 1.02], [1, 0.98]].every(([a, b]) => F.weibullLogLik(recs, wb.shape * a, wb.scale * b) < ll));
  check("威布尔 k=1 退化为指数：对数似然相同", close(F.weibullLogLik(recs, 1, 1 / ex.rate), ex.logLik, 1e-9));
  check(`AIC：指数 ${fx(ex.aic, 2)}、威布尔 ${fx(wb.aic, 2)}`, fx(ex.aic, 2) === "52.39" && fx(wb.aic, 2) === "52.63");
  const km = SA.kaplanMeier(recs);
  const t1 = lesson(99).data.tables[0].rows;
  check("第 99 课表 1：风险集、KM、指数 S(t)", t1.every((row, i) => Number(row[3]) === km.rows[i].atRisk && row[4] === fx(km.rows[i].survival, 4) && (row[5] === "—" || row[5] === fx(F.expSurvival(Number(row[1]), ex.rate), 4))), JSON.stringify(t1));
  const Sw = (t) => F.weibullSurvival(t, wb.shape, wb.scale);
  const Se = (t) => F.expSurvival(t, ex.rate);
  const condW = [800, 1000, 1200].map((t) => F.conditionalFailure(Sw, t, 200));
  const t2 = lesson(99).data.tables[1].rows;
  check("第 99 课表 2：AIC 与 200 小时条件故障概率", t2[0][2] === fx(ex.aic, 2) && t2[1][2] === fx(wb.aic, 2) && [3, 4, 5].every((j, i) => t2[0][j] === pct(F.conditionalFailure(Se, [800, 1000, 1200][i], 200)) && t2[1][j] === pct(condW[i])), JSON.stringify(t2));
  check("指数模型无记忆：条件故障概率与已运行时间无关 = 1 − e^{−200λ}", [0, 500, 5000].every((t) => close(F.conditionalFailure(Se, t, 200), 1 - Math.exp(-200 * ex.rate), 1e-12)));
  const dist = F.poissonBinomial(condW);
  check("泊松二项：P(N=0) = 0.3616，P(N≤2) = 0.9773 → 备 2 个", fx(dist[0], 4) === "0.3616" && fx(dist[0] + dist[1] + dist[2], 4) === "0.9773" && F.quantileCount(dist, 0.95) === 2);
  check("泊松二项：概率和 = 1，均值 = Σpᵢ", close(dist.reduce((a, b) => a + b, 0), 1, 1e-12) && close(dist.reduce((s, v, k) => s + k * v, 0), condW.reduce((a, b) => a + b, 0), 1e-12));
  check("泊松二项 pᵢ 全相同 = 二项分布", F.poissonBinomial([0.3, 0.3, 0.3, 0.3]).every((v, k) => close(v, R.binomialPmf(k, 4, 0.3), 1e-12)));
  check("gammaP(1, x) = 1 − e^{−x}", [0.1, 1, 5, 20].every((x) => close(F.gammaP(1, x), 1 - Math.exp(-x), 1e-12)));
  check("gammaP(3, 2) = 1 − e^{−2}(1+2+2) = 0.323324", fx(F.gammaP(3, 2), 6) === fx(1 - Math.exp(-2) * 5, 6));
  const q = F.gammaQuantile(0.95, 4, 2);
  check("gammaQuantile 是 gammaP 的反函数", close(F.gammaP(4, q * 2), 0.95, 1e-9));
  const post = F.gammaPosterior(recs, 2, 2000);
  check("贝叶斯：后验 Gamma(2+3, 2000+4900)，均值 5/6900", post.shape === 5 && post.rate === 6900 && close(post.mean, 5 / 6900, 1e-15) && post.lower < post.mean && post.mean < post.upper);
  check("伽马密度积分 ≈ 1", close(Array.from({ length: 20000 }, (_, i) => F.gammaPdf((i + 0.5) * 0.001, 3, 2) * 0.001).reduce((a, b) => a + b, 0), 1, 1e-4));
  // 大样本：威布尔估计接近真实参数
  const sim = SA.simulateMachines(2000, 2, 900, 1500, Rnd.createRng(5));
  const wbig = F.fitWeibull(sim);
  check(`大样本：k̂ ${fx(wbig.shape, 3)} ≈ 2，η̂ ${fx(wbig.scale, 1)} ≈ 900`, Math.abs(wbig.shape - 2) < 0.15 && Math.abs(wbig.scale - 900) < 40);
  check("示例设备群：40 台，含故障与删失", F.SAMPLE_FLEET.length === 40 && F.SAMPLE_FLEET.some((r) => r.event) && F.SAMPLE_FLEET.some((r) => !r.event));
  check("无故障数据：拟合返回 ok = false", !F.fitExponential([{ id: "x", time: 10, event: false }]).ok && !F.fitWeibull([{ id: "x", time: 10, event: false }]).ok);
}

console.log("\n[5] 第 100 课：生产数据分析");
{
  const w = (x, n) => D.wilson(x, n);
  const t1 = lesson(100).data.tables[0].rows;
  check("第 100 课表 1：Wilson 区间", [[900, 60000], [1440, 60000], [2340, 120000]].every(([x, n], i) => {
    const r = w(x, n);
    return t1[i][3] === pct(r.p) && t1[i][4] === `${pct(r.lower)} ～ ${pct(r.upper)}`;
  }), JSON.stringify(t1));
  const small = w(30, 1500);
  check("30/1500：2%，区间 1.40%～2.84%", pct(small.p) === "2.00%" && pct(small.lower) === "1.40%" && pct(small.upper) === "2.84%");
  check("Wilson 0/n 下限为 0", w(0, 50).lower === 0 && w(0, 50).upper > 0);
  // 条件概率四格表：构造与表 2 相同的数据
  const recs = [];
  const add = (n, failuresN, high) => {
    for (let i = 0; i < n; i += 1) recs.push({ date: `d${recs.length}`, line: "A", shift: "白班", output: 1000, defects: high ? 30 : 10, downtime: 0, failures: failuresN });
  };
  add(21, 1, true);
  add(39, 1, false);
  add(27, 0, true);
  add(153, 0, false);
  const cp = D.conditionalHighDefect(recs, 0.025);
  check("表 2：P(H|F) = 0.35，P(H|无故障) = 0.15，P(H) = 0.2，P(F|H) = 0.4375", close(cp.pHighGivenF, 0.35, 1e-12) && close(cp.pHighGivenNoF, 0.15, 1e-12) && close(cp.pHigh, 0.2, 1e-12) && close(cp.pFGivenHigh, 0.4375, 1e-12));
  check("贝叶斯公式与频数一致", close((cp.pHighGivenF * cp.pF) / cp.pHigh, cp.pFGivenHigh, 1e-12));
  // 泊松检验：162/62/14/2
  const counts = [...Array(162).fill(0), ...Array(62).fill(1), ...Array(14).fill(2), ...Array(2).fill(3)];
  const pc = D.poissonCheck(counts);
  check(`泊松检验：λ̂ = 0.4，方差 ${fx(pc.variance, 4)}，离散指数 ${fx(pc.dispersion, 2)}`, close(pc.lambda, 0.4, 1e-12) && fx(pc.variance, 4) === "0.4084" && fx(pc.dispersion, 2) === "1.02");
  const t3 = lesson(100).data.tables[2].rows;
  const exp = [0, 1, 2].map((k) => 240 * pc.rows[k].expected / 240);
  check("第 100 课表 3：期望频数 160.9 / 64.4 / 12.9 / 1.9", t3[1].slice(1, 4).every((v, k) => v === fx(exp[k], 1)) && t3[1][4] === fx(240 * D.poissonTail(3, 0.4), 1), JSON.stringify(t3[1]));
  check("期望频数总和 = 240", close(pc.rows.reduce((s, r) => s + r.expected, 0), 240, 1e-9));
  check("P(X≥2 | λ=0.4) = 6.16%", pct(D.poissonTail(2, 0.4)) === "6.16%");
  const fc = D.defectForecast(0.0195, 120000, 60000);
  check(`预测：均值 1170，SD ${fx(fc.sd, 1)}，范围 ${fx(fc.lower, 0)}～${fx(fc.upper, 0)}`, fc.mean === 1170 && fx(fc.sd, 1) === "41.5" && fx(fc.lower, 0) === "1089" && fx(fc.upper, 0) === "1251");
  // Beta 抽样 / 后验比较
  const rng = Rnd.createRng(100);
  const bs = Array.from({ length: 40000 }, () => D.sampleBeta(3, 7, rng));
  const bm = bs.reduce((a, b) => a + b, 0) / bs.length;
  const bv = bs.reduce((s, x) => s + (x - bm) ** 2, 0) / (bs.length - 1);
  check(`Beta(3,7) 抽样：均值 ${fx(bm, 4)} ≈ 0.3，方差 ${fx(bv, 5)} ≈ 0.01909`, Math.abs(bm - 0.3) < 0.003 && Math.abs(bv - 21 / 1100) < 0.0006);
  const gs = Array.from({ length: 40000 }, () => D.sampleGamma(0.5, rng));
  check("Gamma(0.5) 抽样（a < 1 分支）：均值 ≈ 0.5", Math.abs(gs.reduce((a, b) => a + b, 0) / gs.length - 0.5) < 0.015);
  check("P(p_B > p_A)：表 1 数据 ≈ 1", D.probGreater({ defects: 900, output: 60000 }, { defects: 1440, output: 60000 }, 4000, 1) > 0.999);
  check("P(p_B > p_A)：两组相同 ≈ 0.5", Math.abs(D.probGreater({ defects: 50, output: 2000 }, { defects: 50, output: 2000 }, 20000, 2) - 0.5) < 0.02);
  check("betaPdf 积分 ≈ 1", close(Array.from({ length: 10000 }, (_, i) => D.betaPdf((i + 0.5) / 10000, 3, 7) / 10000).reduce((a, b) => a + b, 0), 1, 1e-4));

  // 示例数据与 CSV
  const sample = D.sampleProductionData();
  check("示例数据：60 天 × 2 线 × 2 班 = 240 条，全部有效", sample.length === 240 && sample.every((r) => D.validateRecord(r) === null));
  check("示例数据：固定种子可复现", JSON.stringify(D.sampleProductionData()) === JSON.stringify(sample));
  const byLine = D.groupStats(sample, "line");
  check(`示例数据：B 线不良率更高（${byLine.map((g) => `${g.key} ${pct(g.defect.p)}`).join("，")}）`, byLine.length === 2 && byLine[1].defect.p > byLine[0].defect.p);
  const byShift = D.groupStats(sample, "shift");
  const night = byShift.find((g) => g.key === "夜班");
  const day = byShift.find((g) => g.key === "白班");
  check(`示例数据：夜班平均故障 ${fx(night.failureRate, 3)} > 白班 ${fx(day.failureRate, 3)}`, night.failureRate > day.failureRate);
  const all = D.groupStats(sample, null)[0];
  check("分组统计：各组产量之和 = 总产量", byLine.reduce((s, g) => s + g.output, 0) === all.output && byShift.reduce((s, g) => s + g.defects, 0) === all.defects);
  const csv = C.toCsvText(D.RECORD_HEADERS, D.recordsToRows(sample));
  const back = D.parseProductionCsv(csv);
  check("CSV 导出再导入保持一致", back.errors.length === 0 && JSON.stringify(back.records) === JSON.stringify(sample));
  const bad = D.parseProductionCsv("date,line,shift,output,defects,downtime,failures\n2026-01-01,A,白班,500,10,0,0\n2026-01-02,A,白班,500,600,0,0\n2026-01-03,A,白班,-5,1,0,0\n2026-01-04,,夜班,500,1,0,0\n2026-01-05,B,夜班,500,1,-1,0");
  check("CSV：英文表头识别，4 个错误行被列出并跳过", bad.records.length === 1 && bad.errors.length === 4, JSON.stringify(bad.errors));
  check("CSV：缺少必需列时报错", D.parseProductionCsv("日期,生产线\n2026-01-01,A").errors[0].includes("缺少"));
  check("CSV：引号内逗号", JSON.stringify(C.splitCsvLine('"a,b",c,"d""e"')) === JSON.stringify(["a,b", "c", 'd"e']));
  check("汇总导出：列数一致", D.groupStatsToRows(byLine).every((r) => r.length === D.SUMMARY_HEADERS.length));
  const disp = D.binomialDispersion(sample);
  check(`二项离散度（示例数据）${fx(disp, 2)} > 1：故障班次不良率更高`, disp > 1);
  const homo = Array.from({ length: 300 }, (_, i) => ({ date: String(i), line: "A", shift: "", output: 1000, defects: R.binomialSample(1000, 0.02, rng), downtime: 0, failures: 0 }));
  check(`二项离散度（同一 p）${fx(D.binomialDispersion(homo), 2)} ≈ 1`, Math.abs(D.binomialDispersion(homo) - 1) < 0.25);
}

console.log("\n[6] 课程内容（KaTeX、练习题）");
{
  check("共 5 课：96–100", lessons.map((l) => l.id).join() === "96,97,98,99,100");
  let texErrors = 0;
  const tryTex = (src, where) => {
    try {
      katex.renderToString(src, { throwOnError: true, strict: "error" });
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
    check(`第 ${l.id} 课：3 道练习、有问题分析与实际应用`, l.exercises.length === 3 && l.problemAnalysis.length > 0 && l.applications.length > 0);
    for (const ex of l.exercises) {
      const opt = ex.options[ex.correctIndex];
      check(`第 ${l.id} 课 ${ex.id}：正确选项含 "${ex.verify.display}"`, opt && opt.text.includes(ex.verify.display), opt?.text);
    }
  }
  check("KaTeX 全部可解析", texErrors === 0, `errors=${texErrors}`);
  const ex = Object.fromEntries(lessons.flatMap((l) => l.exercises.map((e) => [e.id, e])));
  const val = (id) => ex[id].verify.expected;
  const disp = (id) => ex[id].verify.display;
  check("e96-2：P(F|+) = 0.045/0.0925 = 48.65%", pct(val("e96-2")) === disp("e96-2") && close(val("e96-2"), B.posteriorOf({ prior: 0.05, sensitivity: 0.9, falsePositive: 0.05 }, "positive"), 1e-9));
  check("e96-3：两次独立报警 = 94.75%", pct(val("e96-3")) === disp("e96-3") && close(val("e96-3"), B.sequentialPosterior(B.DEFAULT_TEST, ["positive", "positive"], 0)[2].posterior, 1e-9));
  check("e97-1：H([0.5,0.5]) = 1 bit", close(val("e97-1"), E.entropy([0.5, 0.5]), 1e-12));
  check("e97-2：H([0.5,0.25,0.25]) = 1.5 bit", close(val("e97-2"), E.entropy([0.5, 0.25, 0.25]), 1e-12));
  check("e97-3：H([0.9,0.1]) = 0.4690 bit", close(val("e97-3"), E.entropy([0.9, 0.1]), 1e-3) && `${fx(E.entropy([0.9, 0.1]), 4)} bit` === disp("e97-3"));
  check("e98-1：1 − 0.99¹⁶ = 14.85%", pct(val("e98-1")) === disp("e98-1"));
  check("e98-2：0.1×0.06 + 0.9×0.02 = 2.4%", close(val("e98-2"), R.riskTheory({ ...R.DEFAULT_RISK, pRaw: 0.1 }).pDefectAvg, 1e-12));
  check("e98-3：1 − 0.95×0.99¹⁶ = 19.11%", pct(val("e98-3")) === disp("e98-3") && close(val("e98-3"), R.riskTheory(R.DEFAULT_RISK).pAnyEventDay, 1e-12));
  check("e99-2：1 − e^{−0.44} = 35.60%", pct(val("e99-2")) === disp("e99-2"));
  check("e100-1：30/1500 = 2%", close(val("e100-1"), D.wilson(30, 1500).p, 1e-12));
  check("e100-2：12/40 = 30%", close(val("e100-2"), 0.3, 1e-12));
  check("e100-3：P(X≥2 | 0.4) = 6.16%", close(val("e100-3"), D.poissonTail(2, 0.4), 1e-12) && pct(val("e100-3")) === disp("e100-3"));
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
process.exit(failures > 0 ? 1 : 0);
