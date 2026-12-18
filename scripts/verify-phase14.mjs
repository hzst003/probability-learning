/**
 * 第 71–75 课（总体与样本 → 参数估计）数值与内容验证脚本。
 * 运行：node scripts/verify-phase14.mjs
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
function near(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase14-"));
const transpiled = new Map();
async function load(relPath) {
  const abs = path.resolve(relPath);
  const outName = abs.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs");
  const outPath = path.join(tmp, outName);
  if (!transpiled.has(abs)) {
    transpiled.set(abs, outPath);
    let source = fs.readFileSync(abs, "utf8");
    const deps = [];
    source = source.replace(/import\s+type\s+[^;]*;/g, "");
    source = source.replace(/from\s+["'](\.[^"']+)["']/g, (m, spec) => {
      let target = path.resolve(path.dirname(abs), spec);
      if (!fs.existsSync(`${target}.ts`) && fs.existsSync(path.join(target, "index.ts"))) {
        target = path.join(target, "index");
      }
      deps.push(`${target}.ts`);
      const depName = `${target}.ts`.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs");
      return `from "./${depName}"`;
    });
    for (const dep of deps) {
      if (fs.existsSync(dep)) await load(dep);
    }
    const out = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    fs.writeFileSync(outPath, out);
  }
  return import(pathToFileURL(outPath).href);
}

const base = "features/probability/phase14";
const R = await load(`${base}/utils/random.ts`);
const S = await load(`${base}/utils/statistics.ts`);
const P = await load(`${base}/utils/sampling.ts`);
const E = await load(`${base}/utils/estimation.ts`);
const D = await load(`${base}/data/index.ts`);

console.log("[1] 随机数发生器与无放回抽样");
{
  const rng = R.createRng(1);
  const xs = Array.from({ length: 100000 }, () => rng());
  check("均匀分布均值≈0.5", Math.abs(S.mean(xs) - 0.5) < 0.005, `mean=${S.mean(xs)}`);
  check("取值在 [0,1)", xs.every((x) => x >= 0 && x < 1));
  const zs = Array.from({ length: 50000 }, () => R.standardNormal(rng));
  check("标准正态均值≈0", Math.abs(S.mean(zs)) < 0.02);
  check("标准正态方差≈1", Math.abs(S.sampleVariance(zs) - 1) < 0.03);
  const idx = R.sampleIndices(10000, 500, R.createRng(7));
  check("抽到 500 个下标", idx.length === 500);
  check("无重复", new Set(idx).size === 500);
  check("在范围内且升序", idx.every((v, i) => v >= 0 && v < 10000 && (i === 0 || v > idx[i - 1])));
  // 每个位置被抽中的频率应约为 n/N
  const counts = new Array(20).fill(0);
  const r2 = R.createRng(99);
  for (let t = 0; t < 20000; t += 1) for (const i of R.sampleIndices(20, 5, r2)) counts[i] += 1;
  const freqs = counts.map((c) => c / 20000);
  check("每件被抽中概率≈n/N=0.25", freqs.every((f) => Math.abs(f - 0.25) < 0.015), freqs.map((f) => f.toFixed(3)).join(","));
  check("同种子可复现", R.sampleIndices(100, 10, R.createRng(5)).join() === R.sampleIndices(100, 10, R.createRng(5)).join());
  check("randomSeed 是 32 位整数", Number.isInteger(R.randomSeed()) && R.randomSeed() >= 0);
}

console.log("\n[2] 第 73 课：样本均值 / 方差 / 标准差");
{
  const data = [98, 99, 100, 101, 102, 99, 100, 101, 100, 100];
  const s = S.summarize(data);
  check("n=10", s.n === 10);
  check("x̄=100", near(s.mean, 100));
  check("离差平方和=12", near(s.sumSq, 12));
  check("s²=12/9≈1.3333", near(s.variance, 12 / 9));
  check("s≈1.1547", near(s.std, Math.sqrt(12 / 9)));
  check("最大 102 最小 98", s.max === 102 && s.min === 98);
  check("总体方差(÷n)=1.2", near(S.populationVariance(data), 1.2));
  const dev = S.deviationTable(data);
  check("偏差之和=0", Math.abs(dev.reduce((a, r) => a + r.deviation, 0)) < 1e-9);
  check("n<2 时 s² 无定义", Number.isNaN(S.sampleVariance([5])));
  check("练习 73-2：14/3", near(S.sampleVariance([99, 100, 101, 104]), 14 / 3));
  check("练习 73-3：s=2", near(S.sampleStd([98, 100, 102]), 2));
  const bias = E.varianceBiasDemo(100, 2, 5, 20000, 1);
  check("÷n 平均≈3.2（偏小）", Math.abs(bias.avgDivideByN - 3.2) < 0.1, `${bias.avgDivideByN}`);
  check("÷(n−1) 平均≈4（无偏）", Math.abs(bias.avgDivideByNMinus1 - 4) < 0.12, `${bias.avgDivideByNMinus1}`);
}

console.log("\n[3] 第 72 课：抽样方法");
{
  check("比例分配 40/35/25", P.proportionalAllocation([4000, 3500, 2500], 100).join() === "40,35,25");
  check("n=50 → 20/18/12（最大余数）", P.proportionalAllocation([4000, 3500, 2500], 50).join() === "20,18,12");
  check("练习 72-3：5000/3000/2000 抽 200 → 60", P.proportionalAllocation([5000, 3000, 2000], 200)[1] === 60);
  check("分配不超过层容量", P.proportionalAllocation([3, 100], 50).every((v, i) => v <= [3, 100][i]));
  const sys = P.systematicSample(1000, 100, R.createRng(3));
  check("系统抽样 k=10", sys.interval === 10);
  check("系统抽样 100 件、等间隔", sys.indices.length === 100 && sys.indices.every((v, i) => i === 0 || v - sys.indices[i - 1] === 10));
  check("系统抽样起点在 1..10", sys.start >= 1 && sys.start <= 10);
  const pop = P.generateShiftPopulation(P.DEFAULT_SHIFT_SIZES, 100, 72001);
  check("总体 10000 件", pop.products.length === 10000);
  check("100 个批次", pop.batches.length === 100);
  check("班次分组 4000/3500/2500", pop.groups.map((g) => g.length).join() === "4000,3500,2500");
  const strat = P.drawSample(pop, "stratified", 100, R.createRng(1));
  check("分层样本构成 40/35/25", P.shiftComposition(pop, strat.indices).join() === "40,35,25");
  const srs = P.drawSample(pop, "simple", 100, R.createRng(2));
  check("简单随机 100 件无重复", new Set(srs.indices).size === 100);
  const cl = P.drawSample(pop, "cluster", 300, R.createRng(4));
  check("整群抽 3 个批次 300 件", cl.clusters.length === 3 && cl.indices.length === 300);
  const popMean = P.populationMean(pop.products);
  check("总体均值≈99.96", Math.abs(popMean - 99.96) < 0.1, `${popMean}`);
  const cmp = P.compareMethods(pop, 100, 400, 11);
  const by = Object.fromEntries(cmp.map((r) => [r.method, r]));
  check("分层构成偏差≈0", by.stratified.avgShareGap < 0.006);
  check("分层波动 < 简单随机", by.stratified.sdOfMeans < by.simple.sdOfMeans, `${by.stratified.sdOfMeans} vs ${by.simple.sdOfMeans}`);
  check("整群波动最大", by.cluster.sdOfMeans > by.simple.sdOfMeans);
  check("各方法均值接近总体均值", cmp.filter((r) => r.method !== "cluster").every((r) => Math.abs(r.meanOfMeans - popMean) < 0.05));
}

console.log("\n[4] 第 71、74 课：抽样分布与标准误");
{
  check("SE(2,10)=0.6325", near(S.standardError(2, 10), 2 / Math.sqrt(10)));
  check("SE(2,100)=0.2", near(S.standardError(2, 100), 0.2));
  for (const n of [10, 30, 50, 100]) {
    const ms = E.repeatedSampleMeans(100, 2, n, 5000, R.createRng(n));
    const sd = S.sampleStd(ms);
    const se = 2 / Math.sqrt(n);
    check(`n=${n}：均值的平均≈100`, Math.abs(S.mean(ms) - 100) < 3 * se / Math.sqrt(5000) + 0.01);
    check(`n=${n}：实测标准差≈SE=${se.toFixed(4)}`, Math.abs(sd - se) / se < 0.05, `sd=${sd}`);
  }
  const values = P.generateLengths(10000, 100, 2, 71001);
  check("总体 10000 件，σ≈2", values.length === 10000 && Math.abs(S.populationStd(values) - 2) < 0.06);
  const hist = S.histogram([1, 2, 2, 3], 0.5, 3.5, 3);
  check("直方图计数 1/2/1", hist.map((b) => b.count).join() === "1,2,1");
  check("直方图密度积分=1", near(hist.reduce((a, b) => a + b.density * (b.hi - b.lo), 0), 1));
}

console.log("\n[5] 第 75 课：参数估计");
{
  const est = E.pointEstimate([99.8, 100.4, 100.1, 99.9, 100.3], 100);
  check("练习 75-1：x̄=100.1", near(est.xbar, 100.1));
  check("误差=0.1", near(est.error, 0.1, 1e-9));
  const q = E.compareEstimationQuality(100, 2, [10, 30, 100, 500], 2000, 0.5, 5);
  check("估计值标准差随 n 递减", q.every((r, i) => i === 0 || r.sdOfEstimates < q[i - 1].sdOfEstimates));
  check("估计值平均≈μ（不偏）", q.every((r) => Math.abs(r.meanOfEstimates - 100) < 0.05));
  check("平均|误差|≈0.80·σ/√n", q.every((r) => Math.abs(r.meanAbsError - r.theorySE * Math.sqrt(2 / Math.PI)) / r.theorySE < 0.08));
  check("n=500 时 |误差|≤0.5 几乎 100%", q[3].withinTolerance > 0.99);
}

console.log("\n[6] 课程内容：KaTeX 可解析、练习答案一致");
{
  const lessons = D.phase14Lessons;
  check("共 5 课 71–75", lessons.map((l) => l.id).join() === "71,72,73,74,75");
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
    for (const ex of l.exercises) {
      const opt = ex.options[ex.correctIndex];
      check(`第 ${l.id} 课 ${ex.id}：正确选项含 "${ex.verify.display}"`, opt && opt.text.includes(ex.verify.display), opt?.text);
    }
  }
  check("KaTeX 全部可解析", texErrors === 0, `errors=${texErrors}`);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
process.exit(failures > 0 ? 1 : 0);
