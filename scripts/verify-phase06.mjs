/**
 * 第 31–35 课（连续型随机变量、概率密度、密度曲线与面积、均匀分布、指数分布）数值与内容验证脚本。
 * 运行：node scripts/verify-phase06.mjs
 *
 * 1. 用独立算法（高密度 Simpson / 闭式公式）重新计算，与 utils/continuous.ts 对照；
 * 2. 检查总面积 = 1、概率在 [0,1]、边界参数（a=b、λ 极小/极大、NaN、Infinity）不出现 NaN/Infinity；
 * 3. 抽样器的统计性质（均值、方差接近理论值）；
 * 4. 每课练习题数量与答案、课程表格与正文中的数字；
 * 5. 用 KaTeX 渲染所有公式，确认没有语法错误。
 */
import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import ts from "typescript";
import katex from "katex";

let failures = 0;
let checks = 0;
let quiet = false;
function check(name, condition, detail = "") {
  checks += 1;
  if (condition) {
    if (!quiet) console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name} ${detail}`);
  }
}
function near(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
}
const finite = (...values) => values.every((v) => Number.isFinite(v));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase06-"));
const transpiled = new Map();
/** 转译一个 ts 文件（及其相对路径依赖）到临时目录，返回模块 */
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
      if (!fs.existsSync(`${target}.ts`)) target = path.join(target, "index");
      deps.push(`${target}.ts`);
      const depName = `${target}.ts`.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs");
      return `from "./${depName}"`;
    });
    for (const dep of deps) await load(dep);
    const out = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    fs.writeFileSync(outPath, out);
  }
  return import(pathToFileURL(outPath).href);
}

const base = "features/probability/phase06";
const U = await load(`${base}/utils/continuous.ts`);
const lessons = {};
for (const id of [31, 32, 33, 34, 35]) {
  const mod = await load(`${base}/data/lesson${id}.ts`);
  lessons[id] = mod[`lesson${id}`];
}
const dataIndex = await load(`${base}/data/index.ts`);

// ---------- 独立实现 ----------
function refSimpson(f, a, b, n = 200000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
const phi = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
/** 标准正态在 [-z, z] 内的概率（独立数值积分） */
const centralMass = (z) => refSimpson(phi, -z, z);
const bellPdfRef = (mu, sigma, x) => phi((x - mu) / sigma) / sigma;
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

console.log("[1] 均匀分布");
{
  check("U(0,10) P(2≤X≤6)=0.4", near(U.uniformProb(0, 10, 2, 6), 0.4));
  check("U(0,10) P(X≤2)=0.2", near(U.uniformProb(0, 10, 0, 2), 0.2));
  check("U(0,10) P(3≤X≤7)=0.4", near(U.uniformProb(0, 10, 3, 7), 0.4));
  check("U(0,10) P(7≤X≤10)=0.3", near(U.uniformProb(0, 10, 7, 10), 0.3));
  check("U(0,10) E=5", near(U.uniformMean(0, 10), 5));
  check("U(0,10) D=100/12", near(U.uniformVariance(0, 10), 100 / 12));
  check("U(2,8) E=5, D=3", near(U.uniformMean(2, 8), 5) && near(U.uniformVariance(2, 8), 3));
  check("U(0,6): P(X≤2)=1/3, D=3", near(U.uniformProb(0, 6, 0, 2), 1 / 3) && near(U.uniformVariance(0, 6), 3));
  // 期望与方差：独立数值积分
  const a = 1.5;
  const b = 7.25;
  const m = refSimpson((x) => x / (b - a), a, b, 2000);
  const v = refSimpson((x) => ((x - m) * (x - m)) / (b - a), a, b, 2000);
  check("U(a,b) 期望由积分得到", near(U.uniformMean(a, b), m, 1e-9));
  check("U(a,b) 方差由积分得到", near(U.uniformVariance(a, b), v, 1e-9));
  check("U(-0.05,0.05) P(|E|≤0.02)=0.4", near(U.uniformProb(-0.05, 0.05, -0.02, 0.02), 0.4));
  check("U(0,60) P(T≤15)=0.25", near(U.uniformProb(0, 60, 0, 15), 0.25));
  check("U(0,2) P(X≤0.5)=0.25, D=1/3", near(U.uniformProb(0, 2, 0, 0.5), 0.25) && near(U.uniformVariance(0, 2), 1 / 3));
  // 区间概率与位置无关，只与长度有关
  check("等长区间概率相同", near(U.uniformProb(0, 10, 0, 2), U.uniformProb(0, 10, 5, 7)));
  // 区间超出范围
  check("区间部分超出 [a,b] 时被裁剪", near(U.uniformProb(0, 10, -5, 4), 0.4));
  check("区间完全在 [a,b] 之外时概率为 0", U.uniformProb(0, 10, 12, 15) === 0);
}

console.log("\n[2] 指数分布");
{
  const l = 0.5;
  check("E(X)=2, D(X)=4", near(U.expMean(l), 2) && near(U.expVariance(l), 4));
  check("P(X≤1)=1-e^-0.5", near(U.expCdf(l, 1), 1 - Math.exp(-0.5)) && near(U.expCdf(l, 1), 0.39346934, 1e-7));
  check("P(X>2)=e^-1", near(U.expSurvival(l, 2), Math.exp(-1)) && near(U.expSurvival(l, 2), 0.36787944, 1e-7));
  check("F+S=1", [0, 0.3, 1, 2, 7, 30].every((x) => near(U.expCdf(l, x) + U.expSurvival(l, x), 1)));
  check("F 由密度积分得到", [0.5, 1, 2, 5].every((x) => near(refSimpson((t) => U.expPdf(l, t), 0, x, 20000), U.expCdf(l, x), 1e-9)));
  check("总面积（积分到 45/λ）=1", near(refSimpson((t) => U.expPdf(l, t), 0, 90, 200000), 1, 1e-9));
  check("E(X) 由积分得到 = 1/λ", near(refSimpson((t) => t * U.expPdf(l, t), 0, 90, 200000), 2, 1e-8));
  check("E(X²)=2/λ²，D=1/λ²", near(refSimpson((t) => t * t * U.expPdf(l, t), 0, 90, 200000) - 4, 4, 1e-7));
  check("P(1≤X≤4)=e^-0.5-e^-2≈0.4712", near(U.expProb(l, 1, 4), Math.exp(-0.5) - Math.exp(-2)) && near(U.expProb(l, 1, 4), 0.4712, 1e-3));
  check("中位数 ln2/λ 满足 F=0.5", near(U.expCdf(l, U.expQuantile(l, 0.5)), 0.5));
  check("分位数是 F 的反函数", [0.1, 0.5, 0.9, 0.99].every((p) => near(U.expCdf(l, U.expQuantile(l, p)), p, 1e-9)));
  // 无记忆性
  const tests = [
    [2, 1],
    [0, 3],
    [5, 2],
    [50, 4],
  ];
  check(
    "无记忆性 P(X>s+t|X>s)=P(X>t)",
    tests.every(([s, t]) => near(U.expConditionalSurvival(l, s, t), U.expSurvival(l, t), 1e-9) && near(U.expConditionalSurvival(l, s, t), Math.exp(-l * t), 1e-9)),
  );
  check("无记忆性（直接用定义的比值）", near(U.expSurvival(l, 3) / U.expSurvival(l, 2), U.expSurvival(l, 1), 1e-12));
  check("s 很大时条件概率仍有限", Number.isFinite(U.expConditionalSurvival(10, 400, 1)) && near(U.expConditionalSurvival(10, 400, 1), Math.exp(-10), 1e-9));
  check("e^-0.5≈0.6065", near(U.expConditionalSurvival(l, 2, 1), 0.60653066, 1e-7));
  // 不同 λ
  check("表 2：λ=0.25 / 0.5 / 1 的 E、D", [
    [0.25, 4, 16],
    [0.5, 2, 4],
    [1, 1, 1],
  ].every(([lam, mean, variance]) => near(U.expMean(lam), mean) && near(U.expVariance(lam), variance)));
  check("表 2：P(X≤1)、P(X>2)", [
    [0.25, 0.2212, 0.6065],
    [0.5, 0.3935, 0.3679],
    [1, 0.6321, 0.1353],
  ].every(([lam, p1, p2]) => Math.abs(U.expCdf(lam, 1) - p1) < 5e-5 && Math.abs(U.expSurvival(lam, 2) - p2) < 5e-5));
}

console.log("\n[3] 钟形（正态形状）密度、erf 与数值积分");
{
  check("erf(0)=0, erf(∞)=1", U.erf(0) === 0 && U.erf(Infinity) === 1 && U.erf(-Infinity) === -1);
  check(
    "erf 与独立数值积分一致（|x|≤5）",
    [0.1, 0.5, 1, 1.4142135623730951, 2, 3, 4.5, 5].every((x) => Math.abs(U.erf(x) - (2 / Math.sqrt(Math.PI)) * refSimpson((t) => Math.exp(-t * t), 0, x, 40000)) < 1e-8),
  );
  check("erf 为奇函数", [0.3, 1.2, 3.3].every((x) => near(U.erf(-x), -U.erf(x), 1e-14)));
  const m = U.makeDensity({ kind: "bell", mu: 500, sigma: 0.5 });
  check("P(499≤X≤501)≈0.9545（面积 vs 闭式）", Math.abs(U.areaBetween(m, 499, 501) - 0.9545) < 5e-5 && near(U.areaBetween(m, 499, 501), U.exactBetween(m, 499, 501), 1e-8));
  check("P(499.5≤X≤500.5)≈0.6827", Math.abs(U.areaBetween(m, 499.5, 500.5) - 0.6827) < 5e-5);
  check("P(498.5≤X≤501.5)≈0.9973", Math.abs(U.areaBetween(m, 498.5, 501.5) - 0.9973) < 5e-5);
  check("P(X<499)=P(X>501)≈0.0228", Math.abs(U.areaBetween(m, 400, 499) - 0.0228) < 5e-5 && Math.abs(U.areaBetween(m, 501, 600) - 0.0228) < 5e-5);
  check("钟形与独立实现一致（独立 phi）", [498.7, 499.25, 500, 500.9].every((x) => near(m.pdf(x), bellPdfRef(500, 0.5, x), 1e-12)));
  check("f(500)=0.7979", Math.abs(m.pdf(500) - 0.7979) < 5e-5 && near(m.peak, m.pdf(500), 1e-12));
  // 第 31 课：区间缩窄
  const w = [
    [0.5, 0.6827],
    [0.05, 0.0797],
    [0.005, 0.008],
    [0.0005, 0.0008],
  ];
  check("第 31 课：区间收缩的概率", w.every(([h, p]) => Math.abs(U.areaBetween(m, 500 - h, 500 + h) - p) < 6e-5), JSON.stringify(w.map(([h]) => U.areaBetween(m, 500 - h, 500 + h))));
  check("P(X=500)=0（零宽度区间面积）", U.areaBetween(m, 500, 500) === 0);
  // 第 33 课：中点法 4 条
  const mid = [499.25, 499.75, 500.25, 500.75];
  const midSum = mid.reduce((s, x) => s + m.pdf(x), 0) * 0.5;
  check("第 33 课：4 个窄条的中点法面积≈0.9631", Math.abs(midSum - 0.9631) < 5e-4, String(midSum));
  check("第 33 课：窄条的密度 0.2590 / 0.7041", Math.abs(m.pdf(499.25) - 0.259) < 5e-4 && Math.abs(m.pdf(499.75) - 0.7041) < 5e-4);
  // 第 32 课表 2
  const t2 = [
    [498.5, 0.0089],
    [499.0, 0.108],
    [499.5, 0.4839],
    [500.0, 0.7979],
    [500.5, 0.4839],
    [501.0, 0.108],
  ];
  check("第 32 课表 2：密度", t2.every(([x, f]) => Math.abs(m.pdf(x) - f) < 5e-5));
  check("第 32 课：密度比约 7.4 倍", Math.abs(m.pdf(500) / m.pdf(499) - 7.4) < 0.05);
  // 第 32 课表 1
  const bin = (lo, hi) => U.areaBetween(m, lo, hi);
  const t1 = [
    [400, 498.5, 0.0014],
    [498.5, 499, 0.0214],
    [499, 499.5, 0.1359],
    [499.5, 500, 0.3413],
    [500, 500.5, 0.3413],
    [500.5, 501, 0.1359],
    [501, 501.5, 0.0214],
    [501.5, 600, 0.0014],
  ];
  check("第 32 课表 1：各组占比", t1.every(([lo, hi, p]) => Math.abs(bin(lo, hi) - p) < 6e-5));
  check("第 32 课表 1：占比之和=1", Math.abs(t1.reduce((s, r) => s + r[2], 0) - 1) < 1e-9);
  check("第 32 课表 1：频率密度=占比÷0.5", Math.abs(0.3413 / 0.5 - 0.6827) < 1e-4 && Math.abs(0.1359 / 0.5 - 0.2718) < 1e-9 && Math.abs(0.0214 / 0.5 - 0.0428) < 1e-9);
  // 总面积 = 1（参数网格）
  let worst = 0;
  for (const mu of [-3, 0, 500]) {
    for (const sigma of [0.01, 0.1, 0.5, 1, 7]) {
      worst = Math.max(worst, Math.abs(U.totalArea(U.makeDensity({ kind: "bell", mu, sigma })) - 1));
    }
  }
  check("钟形总面积=1（μ、σ 网格）", worst < 1e-6, String(worst));
  worst = 0;
  for (const [a, b] of [[0, 10], [0, 0.5], [-3, 3], [7, 7.1], [2, 100]]) {
    worst = Math.max(worst, Math.abs(U.totalArea(U.makeDensity({ kind: "uniform", a, b })) - 1));
  }
  check("均匀分布总面积=1", worst < 1e-9, String(worst));
  worst = 0;
  for (const lambda of [0.05, 0.1, 0.25, 0.5, 1, 3, 10]) {
    worst = Math.max(worst, Math.abs(U.totalArea(U.makeDensity({ kind: "exponential", lambda })) - 1));
  }
  check("指数分布总面积=1（λ 网格）", worst < 1e-6, String(worst));
}

console.log("\n[4] 面积计算器：数值积分 vs 闭式解");
{
  let worst = 0;
  let worstP = 0;
  const specs = [
    { kind: "uniform", a: 0, b: 10 },
    { kind: "bell", mu: 500, sigma: 0.5 },
    { kind: "bell", mu: 0, sigma: 2 },
    { kind: "exponential", lambda: 0.5 },
    { kind: "exponential", lambda: 3 },
  ];
  for (const spec of specs) {
    const m = U.makeDensity(spec);
    const [v0, v1] = m.view;
    for (let i = 0; i <= 12; i += 1) {
      for (let j = i; j <= 12; j += 1) {
        const a = v0 + ((v1 - v0) * i) / 12;
        const b = v0 + ((v1 - v0) * j) / 12;
        const p = U.areaBetween(m, a, b);
        const q = U.exactBetween(m, a, b);
        worst = Math.max(worst, Math.abs(p - q));
        worstP = Math.max(worstP, p > 1 || p < 0 || !Number.isFinite(p) ? 1 : 0);
      }
    }
  }
  check("2000 段 Simpson 与分布函数的最大误差 < 1e-8", worst < 1e-8, String(worst));
  check("所有区间概率都在 [0,1] 且有限", worstP === 0);
  const u = U.makeDensity({ kind: "uniform", a: 0, b: 10 });
  check("U(0,10) 面积计算器：P(2≤X≤6)=0.4", near(U.areaBetween(u, 2, 6), 0.4, 1e-12));
  check("a>b 时自动交换", near(U.areaBetween(u, 6, 2), 0.4, 1e-12));
  check("端点包含与否结果相同（区间概率与端点无关）", near(U.areaBetween(u, 2, 6), U.areaBetween(u, 2.0000001, 5.9999999), 1e-6));
  check("U(0,10) 在 [-2,12] 超出范围的部分面积为 0", near(U.areaBetween(u, -2, 12), 1, 1e-12));
  check("实验：simpson 对 a≥b 返回 0", U.simpson(Math.sin, 3, 3) === 0 && U.simpson(Math.sin, 4, 3) === 0);
  check("simpson 对 NaN 被积函数不产生 NaN", U.simpson(() => NaN, 0, 1) === 0);
  check("simpson 积分 ∫0..π sin = 2", near(U.simpson(Math.sin, 0, Math.PI), 2, 1e-9));
}

console.log("\n[5] 边界参数：不出现 NaN / Infinity");
{
  const weird = [NaN, Infinity, -Infinity, 0, -1, 1e-300, 1e300, 5];
  let ok = true;
  const bad = [];
  const probe = (name, value) => {
    if (!Number.isFinite(value)) {
      ok = false;
      bad.push(`${name}=${value}`);
    }
  };
  for (const x of weird) {
    probe(`expPdf(${x})`, U.expPdf(0.5, x));
    probe(`expCdf(${x})`, U.expCdf(0.5, x));
    probe(`expSurv(${x})`, U.expSurvival(0.5, x));
    probe(`bellPdf(${x})`, U.bellPdf(500, 0.5, x));
    probe(`bellCdf(${x})`, U.bellCdf(500, 0.5, x));
    probe(`uniformPdf(${x})`, U.uniformPdf(0, 10, x));
    probe(`uniformCdf(${x})`, U.uniformCdf(0, 10, x));
    for (const y of weird) {
      probe(`uniformProb(${x},${y})`, U.uniformProb(0, 10, x, y));
      probe(`expProb(${x},${y})`, U.expProb(0.5, x, y));
      probe(`expCond(${x},${y})`, U.expConditionalSurvival(0.5, x, y));
    }
    probe(`uniformMean(${x})`, U.uniformMean(x, 10));
    probe(`uniformMean2(${x})`, U.uniformMean(0, x));
    probe(`uniformVar(${x})`, U.uniformVariance(x, x));
    probe(`expMean(${x})`, U.expMean(x));
    probe(`expVar(${x})`, U.expVariance(x));
    probe(`quantile(${x})`, U.expQuantile(0.5, x));
    probe(`sanitizeSigma(${x})`, U.sanitizeSigma(x));
    probe(`areaBetween(${x})`, U.areaBetween(U.makeDensity({ kind: "exponential", lambda: x }), 0, 3));
    probe(`totalArea(bell ${x})`, U.totalArea(U.makeDensity({ kind: "bell", mu: 0, sigma: x })));
    probe(`totalArea(uniform ${x})`, U.totalArea(U.makeDensity({ kind: "uniform", a: x, b: x })));
  }
  check("各函数对 NaN / ±Infinity / 0 / 极端值均返回有限数", ok, bad.slice(0, 6).join(" "));
  check("a=b 的均匀分布被修正为宽度 ≥ 0.1", U.sanitizeUniform(3, 3).b - U.sanitizeUniform(3, 3).a >= 0.1 - 1e-12);
  check("λ 被限制在 [0.05, 10]", U.sanitizeRate(0) === 0.05 && U.sanitizeRate(1e9) === 10 && U.sanitizeRate(NaN) === 0.5);
  check("概率 clamp", U.clamp01(1.0000001) === 1 && U.clamp01(-1) === 0 && U.clamp01(NaN) === 0);
  const m = U.makeDensity({ kind: "uniform", a: 0, b: 0.5 });
  check("U(0,0.5) 密度为 2 且总面积为 1", near(m.peak, 2) && near(U.totalArea(m), 1, 1e-12));
  check("fnum / fpct 对非有限数显示“—”", U.fnum(NaN) === "—" && U.fpct(Infinity) === "—" && U.fnum(-0.00001, 2) === "0.00");
  // 直方图、统计
  const empty = U.summarize([]);
  check("空样本的统计量有限", finite(empty.min, empty.max, empty.mean, empty.variance) && empty.count === 0);
  const hist = U.histogram([], 0, 10, 10);
  check("空样本的直方图有限", hist.length === 10 && hist.every((b) => finite(b.density, b.center) && b.count === 0));
  check("宽度 0 的直方图不会除以 0", U.histogram([1, 2, 3], 5, 5, 4).every((b) => finite(b.density)));
  const h2 = U.histogram([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, NaN], 0, 10, 10);
  check("直方图：右端点计入最后一组，区间外和 NaN 被忽略", h2.reduce((s, b) => s + b.count, 0) === 11 && h2[9].count === 2);
  check("直方图面积（密度×组距）之和=1", near(h2.reduce((s, b) => s + b.density * (b.hi - b.lo), 0), 1, 1e-12));
  check("countInRange 含端点", U.countInRange([1, 2, 3, 4], 2, 3) === 2 && U.countInRange([1, 2, 3, 4], 3, 2) === 2);
  check("generateWeights 对异常数量安全", U.generateWeights(NaN, 500, 1).length === 0 && U.generateWeights(-5, 500, 1).length === 0 && U.generateWeights(100, 500, NaN, makeRng(1)).every(Number.isFinite));
}

console.log("\n[6] 随机采样的统计性质");
{
  const rng = makeRng(20260516);
  const N = 200000;
  const exp = Array.from({ length: N }, () => U.sampleExponential(0.5, rng));
  const es = U.summarize(exp);
  check("指数采样：平均值≈2", Math.abs(es.mean - 2) < 0.03, String(es.mean));
  check("指数采样：方差≈4", Math.abs(es.variance - 4) < 0.15, String(es.variance));
  check("指数采样：P(X≤1)≈0.3935", Math.abs(exp.filter((x) => x <= 1).length / N - 0.3935) < 0.005);
  const s2 = exp.filter((x) => x > 2);
  check("指数采样：无记忆性 P(X>3|X>2)≈0.6065", Math.abs(s2.filter((x) => x > 3).length / s2.length - 0.6065) < 0.01);
  check("采样器在 rng=0 / 接近 1 时仍有限", U.sampleExponential(0.5, () => 0) === 0 && Number.isFinite(U.sampleExponential(0.5, () => 0.9999999999999999)));
  const uni = Array.from({ length: N }, () => U.sampleUniform(0, 10, rng));
  const us = U.summarize(uni);
  check("均匀采样：平均值≈5", Math.abs(us.mean - 5) < 0.05, String(us.mean));
  check("均匀采样：方差≈8.33", Math.abs(us.variance - 100 / 12) < 0.1, String(us.variance));
  check("均匀采样：落在 [0,10] 内", us.min >= 0 && us.max <= 10);
  check("均匀采样：P(3≤X≤7)≈0.4", Math.abs(U.countInRange(uni, 3, 7) / N - 0.4) < 0.01);
  const ws = U.generateWeights(100000, 500, 1, rng);
  const wstat = U.summarize(ws);
  check("产品重量：全部在 500±1 克内", wstat.min >= 499 && wstat.max <= 501);
  check("产品重量：平均值≈500", Math.abs(wstat.mean - 500) < 0.01, String(wstat.mean));
  check("产品重量：几乎没有恰好等于 500 的", ws.filter((w) => w === 500).length === 0);
  check("产品重量：互不相同（几乎）", new Set(ws).size > 99990);
  const seededA = U.generateWeights(20, 500, 1, U.createSeededRng(20260516));
  const seededB = U.generateWeights(20, 500, 1, U.createSeededRng(20260516));
  check("种子相同则样本相同（首屏渲染确定性）", seededA.every((v, i) => v === seededB[i]));
  const five = [499.8, 500.2, 499.5, 500.1, 500.6];
  check("第 31 课：5 件产品平均 500.04", near(U.summarize(five).mean, 500.04, 1e-12) && near(U.summarize(five).max - U.summarize(five).min, 1.1, 1e-9));
}

console.log("\n[7] 课程表格与正文中的数字");
{
  const j = (id) => JSON.stringify(lessons[id]);
  check("第 31 课：表 2 读数个数 21 / 201 / 2001", ["21 个", "201 个", "2001 个"].every((s) => j(31).includes(s)) && (501 - 499) / 0.1 + 1 === 21 && (501 - 499) / 0.01 + 1 === 201 && Math.round((501 - 499) / 0.001 + 1) === 2001);
  check("第 31 课含 500.04 / 0.9545 / 0.6827", ["500.04", "0.9545", "0.6827"].every((s) => j(31).includes(s)));
  check("第 32 课含 0.7979 / 0.4839 / 0.1080 / 0.004", ["0.7979", "0.4839", "0.1080", "0.004"].every((s) => j(32).includes(s)));
  check("第 33 课含 0.4 / 0.9545 / 0.0228 / 0.4712 / 0.9631", ["0.4", "0.9545", "0.0228", "0.4712", "0.9631"].every((s) => j(33).includes(s)));
  check("第 34 课含 0.2 / 0.4 / 8.33 / 2.89", ["0.2", "0.4", "8.33", "2.89"].every((s) => j(34).includes(s)) && Math.abs(Math.sqrt(100 / 12) - 2.89) < 0.005);
  const t34 = lessons[34].data.tables[0].rows.flatMap((r) => [Number(r[1]), Number(r[3])]);
  check("第 34 课：10 位乘客平均 4.91", near(t34.reduce((s, v) => s + v, 0) / 10, 4.91, 1e-12));
  check("第 35 课含 0.3935 / 0.3679 / 0.6065 / 0.6321", ["0.3935", "0.3679", "0.6065", "0.6321"].every((s) => j(35).includes(s)));
  // 第 35 课表 1
  const rows = lessons[35].data.tables[0].rows;
  check(
    "第 35 课表 1：f(x)、F(x)、P(X>x) 与公式一致",
    rows.every((r) => {
      const x = Number(r[0]);
      return Math.abs(U.expPdf(0.5, x) - Number(r[1])) < 5e-5 && Math.abs(U.expCdf(0.5, x) - Number(r[2])) < 5e-5 && Math.abs(U.expSurvival(0.5, x) - Number(r[3])) < 5e-5;
    }),
  );
  // 第 35 课：中位数
  check("第 35 课：中位数 ln2/λ≈1.39", Math.abs(Math.LN2 / 0.5 - 1.39) < 0.005);
  // 第 35 课案例
  check("第 35 课案例：电子元件 P(X>500)=e^-0.5，网站 P(X≤0.5)=0.6321", near(Math.exp(-0.001 * 500), 0.6065306597, 1e-9) && Math.abs(U.expCdf(2, 0.5) - 0.6321) < 5e-5);
  // 第 32 课：密度 0.4
  check("第 32 课：U(0,2.5) 密度 0.4，P(0≤X≤1)=0.4，P(1≤X≤1.01)=0.004", near(U.makeDensity({ kind: "uniform", a: 0, b: 2.5 }).peak, 0.4) && near(U.uniformProb(0, 2.5, 0, 1), 0.4) && near(U.uniformProb(0, 2.5, 1, 1.01), 0.004, 1e-9));
  check("第 32 课：U(0,0.5) P(0.1≤X≤0.2)=0.2", near(U.uniformProb(0, 0.5, 0.1, 0.2), 0.2, 1e-9));
  check("第 32 课：f=10 on [-0.05,0.05]，P(-0.01≤e≤0.02)=0.3", near(U.makeDensity({ kind: "uniform", a: -0.05, b: 0.05 }).peak, 10) && near(U.uniformProb(-0.05, 0.05, -0.01, 0.02), 0.3, 1e-9));
  check("第 32 课：f=0.5 on [0,2]，P(0.5≤X≤1.5)=0.5", near(U.uniformProb(0, 2, 0.5, 1.5), 0.5, 1e-12));
  check("第 31/32 课：centralMass(z) 与区间概率一致", Math.abs(centralMass(2) - 0.9545) < 5e-5 && Math.abs(centralMass(1) - 0.6827) < 5e-5);
}

console.log("\n[8] 练习题（数量、答案、数值）");
{
  const independent = {
    "e31-3": U.summarize([499.8, 500.2, 499.5, 500.1, 500.6]).mean,
    "e32-2": 1 / 4,
    "e32-3": 0.4 * 0.01,
    "e32-4": 2 * 0.5,
    "e32-5": 0.5 * (1.5 - 0.5),
    "e33-2": U.uniformProb(0, 10, 2, 6),
    "e33-3": U.uniformProb(0, 10, 3, 8),
    "e33-4": U.areaBetween(U.makeDensity({ kind: "bell", mu: 500, sigma: 0.5 }), 499, 501),
    "e34-1": 1 / 10,
    "e34-2": U.uniformProb(0, 10, 7, 10),
    "e34-3": U.uniformVariance(0, 10),
    "e34-4": U.uniformVariance(2, 8),
    "e35-1": U.expMean(0.5),
    "e35-2": U.expSurvival(0.5, 2),
    "e35-3": U.expCdf(0.5, 1),
    "e35-4": U.expConditionalSurvival(0.5, 2, 1),
  };
  for (const id of [31, 32, 33, 34, 35]) {
    const lesson = lessons[id];
    check(`第 ${id} 课：5 道题`, lesson.exercises.length === 5);
    check(`第 ${id} 课：题目 id 不重复`, new Set(lesson.exercises.map((q) => q.id)).size === 5);
    check(`第 ${id} 课：题目覆盖基础/应用/综合`, ["basic", "application", "comprehensive"].every((lv) => lesson.exercises.some((q) => q.level === lv)));
    for (const q of lesson.exercises) {
      check(`${q.id}：3 个选项且 correctIndex 合法`, q.options.length === 3 && q.correctIndex >= 0 && q.correctIndex < 3);
      check(`${q.id}：每个选项都有解释`, q.options.every((o) => o.text.length > 0 && o.note.length > 0) && q.explanation.length > 0);
      check(`${q.id}：正确选项包含 verify.display`, q.options[q.correctIndex].text.includes(q.verify.display), `(${q.verify.display})`);
      if (independent[q.id] !== undefined) {
        check(`${q.id}：verify.expected 与独立计算一致`, Math.abs(independent[q.id] - q.verify.expected) < 1e-6, `${independent[q.id]} vs ${q.verify.expected}`);
      }
    }
  }
  check("e34-4：E(U(2,8))=5", near(U.uniformMean(2, 8), 5));
  check("e35-2/e35-3/e35-4 的 display 与独立值四舍五入一致", independent["e35-2"].toFixed(4) === "0.3679" && independent["e35-3"].toFixed(4) === "0.3935" && independent["e35-4"].toFixed(4) === "0.6065");
  check("e33-4 的 display=95.45%", (independent["e33-4"] * 100).toFixed(2) === "95.45");
  check("e34-3 的 display=8.33", independent["e34-3"].toFixed(2) === "8.33");
}

console.log("\n[9] 课程结构与公式");
const RAW_KEYS = new Set(["tex", "latex", "substitution", "symbol"]);
let mathCount = 0;
function renderMath(tex, where) {
  mathCount += 1;
  try {
    katex.renderToString(tex, {
      throwOnError: true,
      displayMode: false,
      strict: (code) => (code === "unicodeTextInMathMode" ? "error" : "ignore"),
    });
  } catch (error) {
    check(`公式可渲染：${where}`, false, `${tex} -> ${error.message}`);
  }
}
function walk(value, where, key = "") {
  if (typeof value === "string") {
    if (RAW_KEYS.has(key)) {
      renderMath(value, where);
    } else {
      const parts = value.split("$");
      check(`$ 成对出现：${where}`, parts.length % 2 === 1, value.slice(0, 40));
      parts.forEach((part, i) => {
        if (i % 2 === 1) renderMath(part, where);
      });
      check(`无 ** 粗体标记：${where}`, !value.includes("**"), value.slice(0, 40));
    }
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => {
      if (typeof item === "string" && (RAW_KEYS.has(key) || (key === "formulas" && where.includes("summary")))) {
        renderMath(item, `${where}[${i}]`);
      } else {
        walk(item, `${where}[${i}]`, key);
      }
    });
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) walk(v, `${where}.${k}`, k);
  }
}
const FIGURES = new Set(["discrete-continuous", "point-zero", "density-vs-probability", "area-probability", "uniform-rectangle", "exponential-curve", "memoryless"]);
const INTERACTIVES = new Set(["weightLab", "densityLab", "areaCalculator", "busLab", "exponentialLab"]);
for (const id of [31, 32, 33, 34, 35]) {
  const lesson = lessons[id];
  quiet = true;
  walk(lesson, `lesson${id}`);
  quiet = false;
  const required = ["intro", "problems", "data", "concepts", "basics", "derivations", "formulas", "figures", "interactives", "cases", "exercises", "summary", "next"];
  check(`第 ${id} 课含 12 步所需全部字段`, required.every((k) => lesson[k] !== undefined && (!Array.isArray(lesson[k]) || lesson[k].length > 0)));
  check(`第 ${id} 课：每个推导都有步骤和结论`, lesson.derivations.every((d) => d.steps.length > 0 && d.conclusion.length > 0));
  check(`第 ${id} 课：每个公式都解释符号并代入数字`, lesson.formulas.every((f) => f.symbols.length > 0 && f.substitution.length > 0));
  check(`第 ${id} 课：id 与标题`, lesson.id === id && lesson.title.length > 0);
  check(`第 ${id} 课：图表与实验 id 已注册`, FIGURES.has(lesson.data.figure) && lesson.figures.every((f) => FIGURES.has(f.id)) && lesson.interactives.every((i) => INTERACTIVES.has(i.id)));
  check(`第 ${id} 课：数据表列数一致`, lesson.data.tables.every((t) => t.rows.every((r) => r.length === t.headers.length)));
  check(`第 ${id} 课：案例有步骤与结论`, lesson.cases.length >= 3 && lesson.cases.every((c) => c.steps.length >= 2 && c.result.length > 0));
  check(`第 ${id} 课：下一课预告完整`, lesson.next.title.length > 0 && lesson.next.questions.length >= 2);
}
check("data/index 能按 id 找到五节课", [31, 32, 33, 34, 35].every((id) => dataIndex.getPhase06Lesson(id)?.id === id) && !dataIndex.isPhase06LessonId(30) && !dataIndex.isPhase06LessonId(36));
console.log(`  共渲染 ${mathCount} 个公式`);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${checks} 项检查，失败 ${failures} 项`);
process.exit(failures === 0 ? 0 : 1);
