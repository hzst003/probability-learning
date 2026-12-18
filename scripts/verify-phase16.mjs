/**
 * 第 81–85 课（单样本检验 → 相关性分析）数值与内容验证脚本。
 * 运行：node scripts/verify-phase16.mjs
 *
 * 参考值：闭式解（χ²(2)、χ²(4)、F(2, ν)、t(1)、k = 2 的学生化极差）、
 * 独立的数值积分，以及标准统计表（R 的 qf / qchisq / qtukey / fisher.test）。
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
function close(a, b, tol) {
  return Math.abs(a - b) <= tol;
}
function rel(a, b, tol) {
  return Math.abs(a - b) <= tol * Math.abs(b);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase16-"));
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

/** 独立的 Simpson 数值积分：∫_a^b f */
function simpson(f, a, b, steps = 20000) {
  const h = (b - a) / steps;
  let s = f(a) + f(b);
  for (let i = 1; i < steps; i += 1) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

const base = "features/probability/phase16";
const D = await load(`${base}/utils/statistical-distributions.ts`);
const O = await load(`${base}/utils/one-sample-test.ts`);
const W = await load(`${base}/utils/two-sample-test.ts`);
const A = await load(`${base}/utils/anova.ts`);
const C = await load(`${base}/utils/chi-square.ts`);
const R = await load(`${base}/utils/correlation.ts`);
const I = await load(`${base}/utils/data-input.ts`);
const RNG = await load("features/probability/phase14/utils/random.ts");
const L = fs.existsSync(`${base}/data/index.ts`) ? await load(`${base}/data/index.ts`) : null;

console.log("[1] 分布函数");
{
  for (const x of [0.5, 3, 5.991464547, 11.7]) {
    check(`χ²(2) 右尾 x=${x} = e^{-x/2}`, rel(D.chiSquareUpperTail(x, 2), Math.exp(-x / 2), 1e-12));
    check(`χ²(4) 右尾 x=${x} = e^{-x/2}(1+x/2)`, rel(D.chiSquareUpperTail(x, 4), Math.exp(-x / 2) * (1 + x / 2), 1e-12));
    check(`χ²(1) 右尾 x=${x} = 2(1-Φ(√x))`, rel(D.chiSquareUpperTail(x, 1), 2 * D.normalUpperTail(Math.sqrt(x)), 1e-10));
  }
  check("χ²(3) 右尾 = 数值积分", close(D.chiSquareUpperTail(4.2, 3), 1 - simpson((x) => D.chiSquarePdf(x, 3), 1e-12, 4.2, 200000), 2e-5));
  check("qchisq(0.95, 1) = 3.841459", close(D.chiSquareCritical(0.05, 1), 3.841458821, 1e-7));
  check("qchisq(0.95, 2) = 5.991465", close(D.chiSquareCritical(0.05, 2), 5.991464547, 1e-7));
  check("qchisq(0.95, 4) = 9.487729", close(D.chiSquareCritical(0.05, 4), 9.487729037, 1e-7));
  check("qchisq(0.99, 6) = 16.81189", close(D.chiSquareCritical(0.01, 6), 16.81189383, 1e-6));
  for (const [f, d2] of [[1.5, 15], [34.5454545, 15], [3.68232, 15], [0.2, 7]]) {
    check(`F(2,${d2}) 右尾 f=${f} 闭式解`, rel(D.fUpperTail(f, 2, d2), (d2 / (d2 + 2 * f)) ** (d2 / 2), 1e-10));
  }
  check("F(3,12) 右尾 = 数值积分", close(D.fUpperTail(2.5, 3, 12), 1 - simpson((x) => D.fPdf(x, 3, 12), 1e-12, 2.5, 200000), 1e-5));
  check("F(1,ν) = t²：P(F>t²) = 2P(T>t)", rel(D.fUpperTail(2.1 ** 2, 1, 9), 2 * D.tUpperTail(2.1, 9), 1e-10));
  check("qf(0.95, 2, 15) = 3.682320", close(D.fCritical(0.05, 2, 15), 3.682320344, 1e-6));
  check("qf(0.95, 3, 20) = 3.098391", close(D.fCritical(0.05, 3, 20), 3.098391212, 1e-6));
  check("qf(0.99, 4, 30) = 4.017877", close(D.fCritical(0.01, 4, 30), 4.017876, 1e-5));
  check("t(1) 右尾 = 1/2 − atan(t)/π", close(D.tUpperTail(1.7, 1), 0.5 - Math.atan(1.7) / Math.PI, 1e-12));
  check("qt(0.975, 15) = 2.131450", close(D.tQuantile(0.975, 15), 2.131449546, 1e-8));
  check("t(183.6) 右尾 = 数值积分", close(D.tUpperTail(2.4, 183.6), 0.5 - simpson((x) => D.tPdf(x, 183.6), 0, 2.4), 1e-9));
  // 学生化极差：k = 2 时 Q = √2 |T|
  const q2 = D.studentizedRangeCritical(0.05, 2, 10);
  check("qtukey(0.95, 2, 10) = √2·t(0.975,10) = 3.151064", close(q2, Math.SQRT2 * D.tQuantile(0.975, 10), 2e-3), q2);
  const q3 = D.studentizedRangeCritical(0.05, 3, 15);
  check("qtukey(0.95, 3, 15) = 3.673378", close(q3, 3.673378, 3e-3), q3);
  const q4 = D.studentizedRangeCritical(0.05, 4, 20);
  check("qtukey(0.95, 4, 20) = 3.958293", close(q4, 3.958293, 3e-3), q4);
  check("学生化极差右尾在临界值处 = 0.05", close(D.studentizedRangeUpperTail(q3, 3, 15), 0.05, 1e-6));
  check("非法自由度 → NaN", Number.isNaN(D.fUpperTail(1, 0, 3)) && Number.isNaN(D.chiSquareUpperTail(1, -1)));
}

console.log("\n[2] 第 81 课：单样本检验");
{
  const base81 = { mu0: 100, xbar: 100.4, s: 2, sigma: 2, sigmaKnown: true, n: 100, alpha: 0.05, direction: "two" };
  const z = O.oneSampleTest(base81);
  check("z = 2", close(z.stat, 2, 1e-12));
  check("SE = 0.2", close(z.se, 0.2, 1e-12));
  check("双侧 P = 0.0455003", close(z.p, 0.04550026, 1e-7));
  check("临界值 ±1.959964", close(z.critical.upper, 1.959963985, 1e-8) && close(z.critical.lower, -1.959963985, 1e-8));
  check("拒绝 H₀", z.reject === true);
  check("95% CI = [100.008, 100.792]", close(z.ci[0], 100.00799, 1e-4) && close(z.ci[1], 100.79201, 1e-4));
  const right = O.oneSampleTest({ ...base81, direction: "right" });
  check("右侧 P = 0.02275", close(right.p, 0.02275013, 1e-8));
  const left = O.oneSampleTest({ ...base81, direction: "left" });
  check("左侧 P = 0.97725", close(left.p, 0.97724987, 1e-8) && left.reject === false);
  const t = O.oneSampleTest({ ...base81, sigmaKnown: false, s: 2.5, n: 16 });
  check("t = 0.64, df = 15", close(t.stat, 0.64, 1e-12) && t.df === 15);
  check("t 双侧 P = 2·P(T15>0.64)", close(t.p, 2 * D.tUpperTail(0.64, 15), 1e-14));
  check("t 小样本给出提醒", t.warnings.length > 0);
  check("s = 0 报错", O.oneSampleTest({ ...base81, sigmaKnown: false, s: 0 }).ok === false);
  check("n = 1 的 t 检验报错", O.oneSampleTest({ ...base81, sigmaKnown: false, n: 1 }).ok === false);
  check("σ ≤ 0 报错", O.oneSampleTest({ ...base81, sigma: 0 }).ok === false);
  check("n 非整数报错", O.oneSampleTest({ ...base81, n: 10.5 }).ok === false);
  const sim = O.simulateUnderNull(base81, z, 4000, RNG.createRng(1));
  check(`模拟 H₀ 拒绝率 ≈ α（${sim.rejectRate}）`, Math.abs(sim.rejectRate - 0.05) < 0.015);
  check(`模拟 P ≈ 理论 P（${sim.extremeRate}）`, Math.abs(sim.extremeRate - z.p) < 0.015);
  check("结论：不拒绝时不说“证明符合”", O.oneSampleConclusion(base81, { ...z, reject: false }).includes("不代表证明"));
}

console.log("\n[3] 第 82 课：Welch 双样本检验");
{
  const a = { n: 100, mean: 100.2, sd: 1.5 };
  const b = { n: 100, mean: 100.8, sd: 2.0 };
  const w = W.welchTest({ a, b, alpha: 0.05, direction: "two" });
  check("SE = 0.25", close(w.se, 0.25, 1e-12));
  check("t = −2.4", close(w.t, -2.4, 1e-12));
  const dfRef = (0.0225 + 0.04) ** 2 / (0.0225 ** 2 / 99 + 0.04 ** 2 / 99);
  check(`Welch df = ${dfRef.toFixed(4)}`, close(w.df, dfRef, 1e-9));
  check("P = 2·P(T_ν > 2.4)（数值积分）", close(w.p, 2 * (0.5 - simpson((x) => D.tPdf(x, dfRef), 0, 2.4)), 1e-9));
  check("95% CI 包含 −0.6，且不含 0", w.ci[0] < -0.6 && w.ci[1] > -0.6 && w.ci[1] < 0);
  check("合并方差 df = 198", w.pooled.df === 198);
  // 原始数据与 R t.test(x, y) 的对照：x = 1..5, y = c(2, 4, 6, 8, 20)
  const x = [1, 2, 3, 4, 5];
  const y = [2, 4, 6, 8, 20];
  const r = W.welchTest({ a: W.summarizeGroup(x), b: W.summarizeGroup(y), alpha: 0.05, direction: "two" });
  const vx = 2.5;
  const vy = I.varianceOf(y);
  check("原始数据 t", close(r.t, (3 - 8) / Math.sqrt(vx / 5 + vy / 5), 1e-12));
  check("原始数据 df", close(r.df, (vx / 5 + vy / 5) ** 2 / ((vx / 5) ** 2 / 4 + (vy / 5) ** 2 / 4), 1e-12));
  check("一组为空报错", W.welchTest({ a: W.summarizeGroup([]), b, alpha: 0.05, direction: "two" }).ok === false);
  check("一组 n = 1 报错", W.welchTest({ a: W.summarizeGroup([3]), b, alpha: 0.05, direction: "two" }).ok === false);
  check("两组方差都为 0 报错", W.welchTest({ a: W.summarizeGroup([1, 1]), b: W.summarizeGroup([2, 2]), alpha: 0.05, direction: "two" }).ok === false);
  const ex = I.exactMeanSample(100, 100.2, 1.5, RNG.createRng(8201));
  check("教学样本均值精确为 100.2", close(I.meanOf(ex), 100.2, 1e-9));
  check("教学样本标准差约 1.5", Math.abs(I.sdOf(ex) - 1.5) < 0.01);
  check("解析数字列表", JSON.stringify(I.parseNumberList("1, 2，3 4\n5;abc").values) === "[1,2,3,4,5]");
}

console.log("\n[4] 第 83 课：单因素方差分析");
{
  const groups = [
    { name: "A", values: [100, 101, 99, 102, 100, 101] },
    { name: "B", values: [103, 104, 102, 105, 103, 104] },
    { name: "C", values: [98, 99, 97, 100, 98, 99] },
  ];
  const r = A.oneWayAnova(groups);
  check("组均值 100.5 / 103.5 / 98.5", r.groups.map((g) => g.mean).join() === "100.5,103.5,98.5");
  check("总均值 100.8333", close(r.grandMean, 1815 / 18, 1e-12));
  check("SSB = 76", close(r.ssb, 76, 1e-9));
  check("SSW = 16.5", close(r.ssw, 16.5, 1e-9));
  check("SST = 92.5", close(r.sst, 92.5, 1e-9));
  check("df = 2, 15", r.dfB === 2 && r.dfW === 15);
  check("MSB = 38, MSW = 1.1", close(r.msb, 38, 1e-12) && close(r.msw, 1.1, 1e-12));
  check("F = 34.5455", close(r.F, 38 / 1.1, 1e-12));
  check("P = (15/(15+2F))^{7.5}", rel(r.p, (15 / (15 + 2 * r.F)) ** 7.5, 1e-10), r.p);
  check("拒绝 H₀", r.reject);
  check("η² = 76/92.5", close(r.etaSquared, 76 / 92.5, 1e-12));
  // 与独立实现对照：SST 直接计算
  const all = groups.flatMap((g) => g.values);
  const gm = I.meanOf(all);
  check("SSB + SSW = Σ(x − x̄)²", close(all.reduce((s, v) => s + (v - gm) ** 2, 0), r.ssb + r.ssw, 1e-9));
  const ab = r.tukey.find((p) => p.a === "A" && p.b === "B");
  check("Tukey A−B：q = 3/√(1.1/6)", close(ab.q, 3 / Math.sqrt(1.1 / 6), 1e-9));
  check("Tukey 三对都显著", r.tukey.every((p) => p.significant));
  check("Tukey 临界值 ≈ 3.673", close(r.qCrit, 3.673378, 3e-3));
  check("方差齐性：三组 SD 相同 → 通过", r.checks[1].ok);
  // 两组 ANOVA：F = t²（合并方差）
  const two = A.oneWayAnova(groups.slice(0, 2));
  const tw = W.welchTest({ a: W.summarizeGroup(groups[0].values), b: W.summarizeGroup(groups[1].values), alpha: 0.05, direction: "two" });
  check("k = 2 时 F = 合并 t²", close(two.F, tw.pooled.t ** 2, 1e-9));
  check("k = 2 时 ANOVA P = 合并 t 检验 P", close(two.p, tw.pooled.p, 1e-10));
  check("组内无波动报错", A.oneWayAnova([{ name: "A", values: [1, 1] }, { name: "B", values: [2, 2] }]).ok === false);
  check("某组只有 1 个数据报错", A.oneWayAnova([{ name: "A", values: [1] }, { name: "B", values: [2, 3] }]).ok === false);
  check("某组为空报错", A.oneWayAnova([{ name: "A", values: [] }, { name: "B", values: [2, 3] }]).ok === false);
  check("3 次两两比较整体错误率 = 0.142625", close(A.familywiseError(0.05, 3), 0.142625, 1e-9));
}

console.log("\n[5] 第 84 课：卡方独立性检验");
{
  const table = [
    [30, 15],
    [20, 35],
    [10, 20],
  ];
  const r = C.chiSquareIndependence(table);
  check("行总数 45/55/30", r.rowTotals.join() === "45,55,30");
  check("列总数 60/70，N = 130", r.colTotals.join() === "60,70" && r.N === 130);
  check("E₁₁ = 45×60/130 = 20.769", close(r.expected[0][0], 2700 / 130, 1e-12));
  check("期望频数行和 = 观察行和", r.expected.every((row, i) => close(row[0] + row[1], r.rowTotals[i], 1e-9)));
  let chi = 0;
  for (let i = 0; i < 3; i += 1) for (let j = 0; j < 2; j += 1) {
    const e = (r.rowTotals[i] * r.colTotals[j]) / 130;
    chi += (table[i][j] - e) ** 2 / e;
  }
  check(`χ² = ${chi.toFixed(4)}`, close(r.chi2, chi, 1e-10));
  check("df = 2", r.df === 2);
  check("P = e^{−χ²/2}", rel(r.p, Math.exp(-chi / 2), 1e-12));
  check("临界值 5.9915", close(r.critical, 5.991464547, 1e-7));
  check("期望频数条件满足", r.conditionOk);
  check("Cramér's V", close(r.cramersV, Math.sqrt(chi / 130), 1e-12));
  // 小期望频数
  const small = C.chiSquareIndependence([
    [3, 1],
    [1, 3],
  ]);
  check("小样本：条件不满足", small.conditionOk === false);
  check("Fisher [[3,1],[1,3]] = 0.4857143", close(C.fisherExact2x2([[3, 1], [1, 3]]), 0.4857142857, 1e-9));
  check("Fisher [[10,0],[0,10]] = 2/C(20,10)", rel(C.fisherExact2x2([[10, 0], [0, 10]]), 2 / 184756, 1e-9));
  check("Fisher [[1,9],[11,3]] = 0.002759", close(C.fisherExact2x2([[1, 9], [11, 3]]), 0.002759456, 1e-8));
  const mc = C.monteCarloChiSquare(r, 4000, RNG.createRng(7));
  check(`蒙特卡洛 P ≈ 卡方 P（${mc.p.toFixed(4)} vs ${r.p.toFixed(4)}）`, Math.abs(mc.p - r.p) < 0.004);
  check("负数报错", C.chiSquareIndependence([[1, -1], [2, 3]]).ok === false);
  check("小数报错", C.chiSquareIndependence([[1.5, 1], [2, 3]]).ok === false);
  check("整行为 0 报错", C.chiSquareIndependence([[0, 0], [2, 3]]).ok === false);
  check("整列为 0 报错", C.chiSquareIndependence([[0, 1], [0, 3]]).ok === false);
  check("只有 1 行报错", C.chiSquareIndependence([[1, 2]]).ok === false);
}

console.log("\n[6] 第 85 课：相关性分析");
{
  const x = [2, 3, 4, 5, 6, 7];
  const y = [20, 25, 28, 35, 38, 43];
  const r = R.pearson(x, y);
  check("x̄ = 4.5, ȳ = 31.5", close(r.meanX, 4.5, 1e-12) && close(r.meanY, 31.5, 1e-12));
  check("Sxy = 80.5, Sxx = 17.5, Syy = 373.5", close(r.sxy, 80.5, 1e-9) && close(r.sxx, 17.5, 1e-9) && close(r.syy, 373.5, 1e-9));
  check("r = 80.5/√(17.5×373.5)", close(r.r, 80.5 / Math.sqrt(17.5 * 373.5), 1e-12), r.r);
  check("斜率 4.6，截距 10.8", close(r.slope, 4.6, 1e-12) && close(r.intercept, 10.8, 1e-12));
  check("残差和 = 0", close(r.residuals.reduce((a, b) => a + b, 0), 0, 1e-9));
  check("df = 4", r.test.df === 4);
  const tRef = (r.r * 2) / Math.sqrt(1 - r.r ** 2);
  check("t = r√4/√(1−r²)", close(r.test.t, tRef, 1e-9));
  check("P = 2P(T₄ > t)", rel(r.test.p, 2 * D.tUpperTail(tRef, 4), 1e-10));
  check("相关检验 P = 回归斜率检验 P", (() => {
    const se = Math.sqrt(r.residuals.reduce((s, e) => s + e * e, 0) / 4 / 17.5);
    return close(r.slope / se, tRef, 1e-8);
  })());
  check("方向：正相关，强度很强", r.direction === "正相关" && r.strength === "很强");
  const neg = R.pearson([1, 2, 3, 4], [8, 6, 4, 2]);
  check("完全负相关 r = −1", close(neg.r, -1, 1e-12) && neg.test.p === 0);
  const parab = R.pearson([-2, -1, 0, 1, 2], [4, 1, 0, 1, 4]);
  check("抛物线 y = x²：r = 0（有关系但非线性）", close(parab.r, 0, 1e-12));
  check("x 全相同报错", R.pearson([1, 1, 1], [1, 2, 3]).ok === false);
  check("y 全相同报错", R.pearson([1, 2, 3], [5, 5, 5]).ok === false);
  check("长度不等报错", R.pearson([1, 2], [1]).ok === false);
  check("空数据报错", R.pearson([], []).ok === false);
  check("n = 2 时不做检验", R.pearson([1, 2], [3, 5]).test === null);
}

if (L) {
  console.log("\n[7] 课程内容（KaTeX、练习题）");
  const lessons = L.phase16Lessons;
  check("共 5 课：81–85", lessons.map((l) => l.id).join() === "81,82,83,84,85");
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

  const ex = Object.fromEntries(lessons.flatMap((l) => l.exercises.map((e) => [e.id, e.verify.expected])));
  const r2 = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  check("e81-1 z", close(ex["e81-1"], (100.3 - 100) / (1.5 / Math.sqrt(36)), 1e-9));
  check("e81-2 t", close(ex["e81-2"], r2((49.2 - 50) / (1.6 / Math.sqrt(16)), 2), 1e-9));
  check("e82-1 SE", close(ex["e82-1"], Math.sqrt(0.09 / 50 + 0.16 / 50) * 1, 1e-3));
  check("e82-2 t", close(ex["e82-2"], r2(-0.5 / Math.sqrt(4 / 100 + 9 / 100), 2), 1e-9));
  check("e83-1 F", close(ex["e83-1"], 40 / 8, 1e-9));
  check("e83-2 df", ex["e83-2"] === 27);
  check("e83-3 整体错误率", close(ex["e83-3"], r2(A.familywiseError(0.05, 6), 3), 1e-9));
  check("e84-1 E", close(ex["e84-1"], (40 * 50) / 100, 1e-9));
  check("e84-2 df", ex["e84-2"] === (4 - 1) * (3 - 1));
  check("e85-1 t", close(ex["e85-1"], r2((0.6 * Math.sqrt(18)) / Math.sqrt(1 - 0.36), 2), 1e-9));
  check("e85-2 df", ex["e85-2"] === 23);
}

console.log("\n[8] 课程文案中的数字");
{
  const r = (v, d) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);
  check("81 z 双侧 P = 0.0455", r(2 * D.normalUpperTail(2), 4) === "0.0455");
  check("81 t(99) 双侧 P(t=2) = 0.0482", r(2 * D.tUpperTail(2, 99), 4) === "0.0482");
  check("81 t(99) 临界值 1.984", r(D.tQuantile(0.975, 99), 3) === "1.984");
  const w = W.welchTest({ a: { n: 100, mean: 100.2, sd: 1.5 }, b: { n: 100, mean: 100.8, sd: 2 }, alpha: 0.05, direction: "two" });
  check(`82 Welch df = 183.6（${w.df}）`, r(w.df, 1) === "183.6");
  check(`82 P = 0.0174（${w.p}）`, r(w.p, 4) === "0.0174");
  check(`82 t 临界值 1.973（${w.tCrit}）`, r(w.tCrit, 3) === "1.973");
  check(`82 CI [−1.093, −0.107]`, r(w.ci[0], 3) === "-1.093" && r(w.ci[1], 3) === "-0.107", w.ci.join());
  const an = A.oneWayAnova([
    { name: "A", values: [100, 101, 99, 102, 100, 101] },
    { name: "B", values: [103, 104, 102, 105, 103, 104] },
    { name: "C", values: [98, 99, 97, 100, 98, 99] },
  ]);
  check(`83 F = 34.55，P = 2.4e-6（${an.p}）`, r(an.F, 2) === "34.55" && an.p.toExponential(1) === "2.4e-6");
  check("83 F 临界值 3.68", r(an.fCrit, 2) === "3.68");
  check(`83 Tukey HSD ≈ 1.57（${an.tukey[0].hsd}）`, r(an.tukey[0].hsd, 2) === "1.57");
  const cs = C.chiSquareIndependence([[30, 15], [20, 35], [10, 20]]);
  check(`84 χ² = 11.72（${cs.chi2}）`, r(cs.chi2, 2) === "11.72");
  check(`84 P = 0.0028（${cs.p}）`, r(cs.p, 4) === "0.0028");
  check("84 期望频数 20.77/24.23/25.38/29.62/13.85/16.15", cs.expected.flat().map((v) => r(v, 2)).join() === "20.77,24.23,25.38,29.62,13.85,16.15", cs.expected.flat().join());
  check("84 贡献 4.10/3.52/1.14/0.98/1.07/0.92", cs.contributions.flat().map((v) => r(v, 2)).join() === "4.10,3.52,1.14,0.98,1.07,0.92", cs.contributions.flat().join());
  check(`84 Cramér V = 0.300（${cs.cramersV}）`, r(cs.cramersV, 3) === "0.300");
  const co = R.pearson([2, 3, 4, 5, 6, 7], [20, 25, 28, 35, 38, 43]);
  check(`85 r = 0.9957（${co.r}）`, r(co.r, 4) === "0.9957");
  check(`85 t = 21.51（${co.test.t}）`, r(co.test.t, 2) === "21.51");
  check(`85 P = 2.8e-5（${co.test.p}）`, co.test.p.toExponential(1) === "2.8e-5");
  check("85 t 临界值 2.776", r(co.test.critical, 3) === "2.776");
  check("85 斜率 4.6 / 截距 10.8 / 残差", r(co.slope, 1) === "4.6" && r(co.intercept, 1) === "10.8" && co.residuals.map((v) => r(v, 1)).join() === "0.0,0.4,-1.2,1.2,-0.4,0.0");
  check("85 r 的 95% CI ≈ [0.959, 1.000]", r(co.ci[0], 3) === "0.959" && r(co.ci[1], 3) === "1.000");
  check("81 n=16、s=2：t = 0.8，P = 0.436", r(2 * D.tUpperTail(0.8, 15), 3) === "0.436");
  check("81 e81-1 双侧 P = 0.230", r(2 * D.normalUpperTail(1.2), 3) === "0.230");
  check("81 e81-2 左侧 P = 0.032", r(D.tUpperTail(2, 15), 3) === "0.032");
  check("81 右侧 P = 0.0228", r(D.normalUpperTail(2), 4) === "0.0228");
  check("81 n=400 双侧 P = 0.000063", r(2 * D.normalUpperTail(4), 6) === "0.000063");
  const e822 = W.welchTest({ a: { n: 100, mean: 0, sd: 2 }, b: { n: 100, mean: 0.5, sd: 3 }, alpha: 0.05, direction: "two" });
  check(`82 e82-2 df = 172.5，P = 0.167（${e822.p}）`, r(e822.df, 1) === "172.5" && r(e822.p, 3) === "0.167");
  check(`82 合并方差 P = 0.0173（${w.pooled.p}）`, r(w.pooled.p, 4) === "0.0173");
  check("82 合并方差 sp = 1.768", r(w.pooled.sp, 3) === "1.768");
  check("83 η² = 82%", r(an.etaSquared * 100, 0) === "82");
  check("83 组标准差 1.049", an.groups.every((g) => r(g.sd, 3) === "1.049"));
  check("83 4 组 6 对 → 26.5%，6 组 15 对 → 53.7%", r(A.familywiseError(0.05, 6) * 100, 1) === "26.5" && r(A.familywiseError(0.05, 15) * 100, 1) === "53.7");
  check("84 调整残差 3.41", r(cs.adjustedResiduals[0][0], 2) === "3.41");
  check("84 df = 6 临界值 12.59", r(D.chiSquareCritical(0.05, 6), 2) === "12.59");
  const small = C.chiSquareIndependence([[3, 1], [1, 3]]);
  check("84 小样本：卡方 P = 0.157，Fisher P = 0.486", r(small.p, 3) === "0.157" && r(C.fisherExact2x2([[3, 1], [1, 3]]), 3) === "0.486");
  check("85 e85-1 P = 0.005", r(2 * D.tUpperTail((0.6 * Math.sqrt(18)) / 0.8, 18), 3) === "0.005");
  check(`85 r² = 0.9914`, r(co.r2, 4) === "0.9914");
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
process.exit(failures > 0 ? 1 : 0);
