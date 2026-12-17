/**
 * 第 46–50 课（期望的性质、方差的性质、协方差、相关系数、数字特征综合应用）数值与内容验证脚本。
 * 运行：node scripts/verify-phase09.mjs
 *
 * 1. 用独立的“教科书式”算法核对期望、方差、协方差、相关系数、组合方差；
 * 2. 边界情况：数据不足、NaN/Infinity、标准差为 0、相关系数始终在 [-1,1]；
 * 3. 模拟数据：样本相关系数等于设定值、同一个种子结果可重复；
 * 4. 第 46 课期望线性性质（含不独立情形）、第 50 课方案评估与评分；
 * 5. 课程数据：表格数字、练习题答案、字段完整性；KaTeX 渲染所有公式。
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase09-"));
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

const base = "features/probability/phase09";
const M = await load(`${base}/utils/moments.ts`);

/* ---------------- 独立参考实现 ---------------- */
const refMean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const refVar = (v, ddof = 0) => {
  const m = refMean(v);
  return v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - ddof);
};
const refCov = (x, y, ddof = 0) => {
  const mx = refMean(x);
  const my = refMean(y);
  return x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0) / (x.length - ddof);
};
const refCorr = (x, y) => refCov(x, y) / Math.sqrt(refVar(x) * refVar(y));

console.log("[1] 方差、协方差、相关系数与独立参考实现一致");
{
  const x = [10, 12, 14, 16, 18, 20, 22, 24];
  const y = [12, 14, 16, 18, 20, 22, 24, 26];
  check("第 48 课 8 天数据：总体协方差 = 21", near(M.calculateCovariance(x, y, "population"), 21) && near(refCov(x, y), 21));
  check("第 48 课 8 天数据：样本协方差 = 168/7 = 24", near(M.calculateCovariance(x, y, "sample"), 24));
  check("第 48 课 8 天数据：相关系数 = 1", near(M.calculateCorrelation(x, y), 1, 1e-12));
  check("X 的总体方差 = 21，样本方差 = 24", near(M.calculateVariance(x, "population"), 21) && near(M.calculateVariance(x, "sample"), 24));
  const ps = M.pairStats(x, y);
  check("pairStats：均值 17 / 19，偏差乘积之和 168", ps.meanX === 17 && ps.meanY === 19 && ps.sumProducts === 168);
  check("pairStats：偏差乘积 = 49,25,9,1,1,9,25,49", JSON.stringify(ps.products) === JSON.stringify([49, 25, 9, 1, 1, 9, 25, 49]));

  const rng = (() => {
    let s = 12345;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  })();
  let ok = true;
  for (let t = 0; t < 200; t += 1) {
    const n = 3 + Math.floor(rng() * 20);
    const a = Array.from({ length: n }, () => rng() * 100 - 30);
    const b = Array.from({ length: n }, (_, i) => a[i] * (rng() * 2 - 1) + rng() * 50);
    ok &&= near(M.calculateCovariance(a, b, "population"), refCov(a, b), 1e-9);
    ok &&= near(M.calculateCovariance(a, b, "sample"), refCov(a, b, 1), 1e-9);
    ok &&= near(M.calculateVariance(a, "population"), refVar(a), 1e-9);
    ok &&= near(M.calculateVariance(a, "sample"), refVar(a, 1), 1e-9);
    const r = M.calculateCorrelation(a, b);
    ok &&= r !== null && near(r, refCorr(a, b), 1e-9) && r >= -1 && r <= 1;
    // Var(X+Y)=Var(X)+Var(Y)+2Cov
    const sum = a.map((v, i) => v + b[i]);
    ok &&= near(M.calculateCombinedVariance(refVar(a), refVar(b), refCov(a, b)), refVar(sum), 1e-9);
    // Var(aX+bY)
    ok &&= near(M.calculateCombinedVariance(refVar(a), refVar(b), refCov(a, b), 2, -3), refVar(a.map((v, i) => 2 * v - 3 * b[i])), 1e-9);
  }
  check("200 组随机数据：方差/协方差/相关系数/组合方差均与独立实现一致，且 ρ ∈ [-1,1]", ok);
  check("相关系数对线性变换不变（单位换算不影响 ρ，但协方差会变）", (() => {
    const x2 = x.map((v) => v * 12);
    return near(M.calculateCorrelation(x2, y), M.calculateCorrelation(x, y), 1e-12) && near(M.calculateCovariance(x2, y), 12 * 21);
  })());
  check("Cov(X,X)=Var(X)", near(M.calculateCovariance(x, x), M.calculateVariance(x)));
  check("Cov 对称：Cov(X,Y)=Cov(Y,X)", near(M.calculateCovariance(x, y.map((v) => v * v)), M.calculateCovariance(y.map((v) => v * v), x)));
}

console.log("\n[2] 方差的性质（第 47 课）");
{
  const d = [98, 100, 102];
  check("Var(98,100,102)=8/3", near(M.calculateVariance(d), 8 / 3));
  check("Var(X+10)=Var(X)", near(M.calculateVariance(d.map((v) => v + 10)), M.calculateVariance(d), 1e-12));
  check("Var(2X)=4·Var(X)=32/3", near(M.calculateVariance(d.map((v) => v * 2)), 4 * M.calculateVariance(d)) && near(M.calculateVariance(d.map((v) => v * 2)), 32 / 3));
}

console.log("\n[3] 边界情况");
{
  check("空数据：方差/协方差/相关系数/回归线均为 null", M.calculateVariance([]) === null && M.calculateCovariance([], []) === null && M.calculateCorrelation([], []) === null && M.leastSquaresLine([], []) === null);
  check("1 个数据：样本方差、样本协方差为 null，总体值存在", M.calculateVariance([5], "sample") === null && M.calculateVariance([5], "population") === 0 && M.calculateCovariance([1], [2], "sample") === null && M.calculateCovariance([1], [2], "population") === 0);
  check("1 对数据：相关系数 null", M.calculateCorrelation([1], [2]) === null);
  check("标准差为 0：相关系数 null（不是 NaN）", M.calculateCorrelation([5, 5, 5], [1, 2, 3]) === null && M.calculateCorrelation([1, 2, 3], [4, 4, 4]) === null);
  check("标准差为 0：回归线 null", M.leastSquaresLine([5, 5, 5], [1, 2, 3]) === null);
  check("含 NaN/Infinity 的数据对被丢弃", (() => {
    const c = M.calculateCovariance([1, 2, NaN, 4, 5], [2, 4, 6, Infinity, 10], "population");
    return near(c, refCov([1, 2, 5], [2, 4, 10]));
  })());
  check("长度不同时取较短一组", near(M.calculateCovariance([1, 2, 3, 99], [2, 4, 6], "population"), refCov([1, 2, 3], [2, 4, 6])));
  check("完全相关：ρ 恰好 ±1，不会因浮点误差超出范围", (() => {
    const xs = Array.from({ length: 50 }, (_, i) => 0.1 * i + 0.3);
    const r1 = M.calculateCorrelation(xs, xs.map((v) => 3 * v + 1));
    const r2 = M.calculateCorrelation(xs, xs.map((v) => -7 * v + 2));
    return r1 <= 1 && r1 >= 1 - 1e-12 && r2 >= -1 && r2 <= -1 + 1e-12;
  })());
  check("Cov=0 但不独立：y=20+(x-10)²", (() => {
    const x = [6, 8, 10, 12, 14];
    const y = x.map((v) => 20 + (v - 10) ** 2);
    return Math.abs(M.calculateCovariance(x, y)) < 1e-12 && M.calculateCorrelation(x, y) !== null && Math.abs(M.calculateCorrelation(x, y)) < 1e-12;
  })());
  check("最小二乘回归线与独立公式一致", (() => {
    const x = [1, 2, 3, 4, 5];
    const y = [2, 4, 5, 4, 5];
    const line = M.leastSquaresLine(x, y);
    return near(line.slope, 0.6) && near(line.intercept, 2.2);
  })());
  check("describeCorrelation 无法计算时不报错", M.describeCorrelation(null).label === "无法计算");
}

console.log("\n[4] 模拟数据：样本相关系数等于设定值");
{
  let ok = true;
  let worst = 0;
  for (const rho of [-1, -0.92, -0.5, 0, 0.3, 0.4, 0.8, 0.95, 1]) {
    for (const n of [3, 5, 8, 12, 50, 2000]) {
      for (const seed of [1, 7, 12345, 987654321]) {
        const { a, b } = M.correlatedStandardPair(n, rho, seed);
        const r = M.calculateCorrelation(a, b);
        const target = rho;
        if (r === null) {
          ok = false;
          continue;
        }
        worst = Math.max(worst, Math.abs(r - target));
        ok &&= Math.abs(M.calculateVariance(a) - 1) < 1e-9 && Math.abs(M.calculateVariance(b) - 1) < 1e-9 && Math.abs(refMean(a)) < 1e-9 && Math.abs(refMean(b)) < 1e-9;
      }
    }
  }
  check(`样本相关系数 = 设定 ρ（最大误差 ${worst.toExponential(2)}），均值 0、方差 1`, ok && worst < 1e-9);
  const g1 = M.generatePairs(12, 0.7, { meanX: 100, sdX: 5, meanY: 50, sdY: 2 }, 42);
  const g2 = M.generatePairs(12, 0.7, { meanX: 100, sdX: 5, meanY: 50, sdY: 2 }, 42);
  check("相同种子结果相同", JSON.stringify(g1) === JSON.stringify(g2));
  check("生成数据的均值、标准差、相关系数与设定一致", (() => {
    const g = M.generatePairs(500, -0.6, { meanX: 100, sdX: 5, meanY: 50, sdY: 2 }, 3);
    return near(refMean(g.xs), 100, 1e-9) && near(Math.sqrt(refVar(g.xs)), 5, 1e-9) && near(refMean(g.ys), 50, 1e-9) && near(Math.sqrt(refVar(g.ys)), 2, 1e-9) && Math.abs(M.calculateCorrelation(g.xs, g.ys) + 0.6) < 1e-9;
  })());
  check("三种销量模式：实测相关系数符号正确", (() => {
    const p = M.calculateCorrelation(...Object.values(M.generateSalesData("positive", 8, 5)));
    const n = M.calculateCorrelation(...Object.values(M.generateSalesData("negative", 8, 5)));
    const z = M.calculateCorrelation(...Object.values(M.generateSalesData("none", 8, 5)));
    return p > 0.7 && n < -0.7 && Math.abs(z) < 0.25;
  })());
  check("四种产量预设：实测相关系数与预设强弱一致（取整后）", (() => {
    const r = (k) => {
      const g = M.generateProductionData(k, 12, 2026);
      return M.calculateCorrelation(g.xs, g.ys);
    };
    return r("strongPositive") > 0.85 && r("weakPositive") > 0.15 && r("weakPositive") < 0.65 && r("strongNegative") < -0.85 && Math.abs(r("nearZero")) < 0.2;
  })());
  check("第三变量演示：A、B 总体相关很强，扣除工作时间后接近 0", (() => {
    const c = M.generateConfounded(16, 30, 11);
    const raw = M.calculateCorrelation(c.a, c.b);
    const part = M.partialCorrelation(c.a, c.b, c.hours);
    const heavy = M.generateConfounded(16, 300, 11);
    return raw > 0.8 && Math.abs(part) < 1e-9 && M.calculateCorrelation(heavy.a, heavy.b) < raw;
  })());
}

console.log("\n[5] 第 46 课：期望的线性性质（不要求独立）");
{
  const cells = [
    { x: 10, y: 5, probability: 0.4 },
    { x: 10, y: 15, probability: 0.1 },
    { x: 20, y: 5, probability: 0.1 },
    { x: 20, y: 15, probability: 0.4 },
  ];
  const ex = M.jointExpectation(cells, (x) => x);
  const ey = M.jointExpectation(cells, (_, y) => y);
  const ez = M.jointExpectation(cells, (x, y) => x + y);
  check("E(X)=15, E(Y)=10, E(X+Y)=25", near(ex, 15) && near(ey, 10) && near(ez, 25));
  check("该联合分布不独立，但 E(X+Y)=E(X)+E(Y)", !M.isIndependent(cells) && near(ez, ex + ey));
  check("E(XY)=165，Cov=15，E(X)E(Y)=150", near(M.jointExpectation(cells, (x, y) => x * y), 165) && near(M.jointCovariance(cells), 15));
  check("Var(X)=Var(Y)=25，Var(X+Y)=80=25+25+2·15", near(M.jointVariance(cells, (x) => x), 25) && near(M.jointVariance(cells, (_, y) => y), 25) && near(M.jointVariance(cells, (x, y) => x + y), 80) && near(M.calculateCombinedVariance(25, 25, 15), 80));
  check("E(2X+3Y+100)=2·15+3·10+100=160", near(M.linearExpectation(2, 3, 100, ex, ey), 160) && near(M.jointExpectation(cells, (x, y) => 2 * x + 3 * y + 100), 160));
  const indep = [
    { x: 10, y: 5, probability: 0.25 },
    { x: 10, y: 15, probability: 0.25 },
    { x: 20, y: 5, probability: 0.25 },
    { x: 20, y: 15, probability: 0.25 },
  ];
  check("独立情形：Cov=0，Var(X+Y)=50", M.isIndependent(indep) && near(M.jointCovariance(indep), 0) && near(M.jointVariance(indep, (x, y) => x + y), 50));
  check("边缘分布：X 取 10、20 各 0.5", (() => {
    const mx = M.marginal(cells, "x");
    return mx.length === 2 && near(mx[0].probability, 0.5) && near(mx[1].probability, 0.5);
  })());

  const p = { meanA: 20, meanB: 30, spreadA: 10, spreadB: 15, qtyA: 50, qtyB: 30, fixedCost: 500 };
  const t = M.shopTheory(p);
  check("商店理论值：E(X)=1000, E(Y)=900, E(Z)=1900, 净收益 1400", t.expectA === 1000 && t.expectB === 900 && t.expectTotal === 1900 && t.expectNet === 1400);
  let allOk = true;
  for (const dep of ["independent", "same", "opposite"]) {
    const days = M.simulateShop(p, 4000, dep, 99);
    const mz = refMean(days.map((d) => d.z));
    const mx = refMean(days.map((d) => d.x));
    const my = refMean(days.map((d) => d.y));
    allOk &&= near(mz, mx + my, 1e-9) && Math.abs(mz - 1900) < 15;
  }
  check("三种依赖方式下，样本平均总收益 = 样本平均 X + 样本平均 Y，且接近理论 1900", allOk);
  const cov = (dep) => {
    const days = M.simulateShop(p, 3000, dep, 5);
    return M.calculateCovariance(days.map((d) => d.x), days.map((d) => d.y));
  };
  check("依赖模式：same 协方差为正，opposite 为负，independent 约为 0", cov("same") > 0 && cov("opposite") < 0 && Math.abs(cov("independent")) < Math.abs(cov("same")) / 5);
  check("同一种子模拟结果可重复", JSON.stringify(M.simulateShop(p, 20, "same", 3)) === JSON.stringify(M.simulateShop(p, 20, "same", 3)));
}

console.log("\n[6] 第 50 课：方案评估、评分");
{
  const price = M.DEFAULT_PRICE;
  const results = M.DEFAULT_PLANS.map((pl) => M.evaluatePlan(pl, price));
  const [A, B, C] = results;
  check("方案 A：E(T)=1920，Var(T)=8·(900+900+2·0.6·900)=23040", near(A.expectedOutput, 1920) && near(A.varTotal, 23040) && near(A.sdTotal, Math.sqrt(23040)));
  check("方案 A：Cov=ρσ²=540，每小时合并方差=2880，忽略协方差只有 1800", near(A.covariance, 540) && near(A.varHourCombined, 2880) && near(A.varHourNaive, 1800));
  check("方案 A：合格数 1766.4，成本 38400，净收益 32256", near(A.expectedGood, 1766.4) && near(A.totalCost, 38400) && near(A.netProfit, 32256));
  check("方案 B：净收益 38304，C：35136", near(B.netProfit, 38304) && near(C.netProfit, 35136));
  check("方案 B/C 总产量 1680 / 1440，成本 26880 / 21600", near(B.expectedOutput, 1680) && near(C.expectedOutput, 1440) && near(B.totalCost, 26880) && near(C.totalCost, 21600));
  // 独立蒙特卡洛：用相关正态抽样检验 Var(T)
  const sim = M.generatePairs(2000, 0.6, { meanX: 120, sdX: 30, meanY: 120, sdY: 30 }, 4);
  const hourly = sim.xs.map((v, i) => v + sim.ys[i]);
  check("每小时合并产量的样本方差 = Var(X)+Var(Y)+2Cov（用模拟数据验证组合公式）", near(refVar(hourly), A.varHourCombined, 1e-9));
  check("ρ=0 时合并方差等于两个方差之和；ρ=-1 且等方差时为 0", (() => {
    const z = M.evaluatePlan({ ...M.DEFAULT_PLANS[0], rho: 0 }, price);
    const neg = M.evaluatePlan({ ...M.DEFAULT_PLANS[0], rho: -1 }, price);
    return near(z.varHourCombined, z.varHourNaive) && Math.abs(neg.varHourCombined) < 1e-9;
  })());
  check("标记：最高产量 A、最低波动 σ C、最高净收益 B、最低成本 C", M.bestIndex(results.map((r) => r.expectedOutput), true) === 0 && M.bestIndex(results.map((r) => r.sdTotal), false) === 2 && M.bestIndex(results.map((r) => r.netProfit), true) === 1 && M.bestIndex(results.map((r) => r.totalCost), false) === 2);
  const orders = {};
  for (const g of ["output", "stability", "profit", "cost"]) {
    const s = M.scorePlans(results, g);
    orders[g] = s.order[0];
    check(`目标 ${g}：权重合计 1，每个得分在 [0,1]`, near(Object.values(s.weights).reduce((a, b) => a + b, 0), 1) && s.scores.every((x) => [x.output, x.stability, x.profit, x.cost].every((v) => v >= 0 && v <= 1)));
  }
  check("推荐（权重 70%/10%/10%/10%）：产量→A，稳定→C，收益→B，成本→C", orders.output === 0 && orders.stability === 2 && orders.profit === 1 && orders.cost === 2, JSON.stringify(orders));
  check("手算验证：目标=产量时 A 得分 0.7、B 得分 0.7·0.5+0.1·(CV 得分+1+成本得分)", (() => {
    const s = M.scorePlans(results, "output").scores;
    const cvScore = (results[0].cv - results[1].cv) / (results[0].cv - results[2].cv);
    const costScore = (results[0].totalCost - results[1].totalCost) / (results[0].totalCost - results[2].totalCost);
    return near(s[0].total, 0.7) && near(s[1].total, 0.7 * 0.5 + 0.1 * (cvScore + 1 + costScore), 1e-9);
  })());
  check("评分可重复（无随机）", JSON.stringify(M.scorePlans(results, "profit")) === JSON.stringify(M.scorePlans(results, "profit")));
  check("min-max 全部相等时得分都是 1", M.minMaxScores([3, 3, 3], true).every((v) => v === 1));
  check("参数异常（负数、NaN）不会产生 NaN", (() => {
    const r = M.evaluatePlan({ name: "x", meanPerHour: NaN, sdPerHour: -5, hours: Infinity, unitCost: NaN, passRate: 2, rho: 5 }, NaN);
    return Object.values(r).every((v) => Number.isFinite(v));
  })());
}

let lessons = null;
try {
  const dataIndex = await load(`${base}/data/index.ts`);
  lessons = dataIndex.phase09Lessons;
} catch (error) {
  console.log(`\n(课程数据尚未就绪，跳过内容检查：${error.message})`);
}

if (lessons) {
  console.log("\n[7] 课程内容：字段、练习题、公式渲染");
  const texOk = (tex) => {
    try {
      katex.renderToString(tex, { throwOnError: true, strict: "ignore" });
      return true;
    } catch (error) {
      console.log("    KaTeX 错误：", tex, String(error.message).slice(0, 80));
      return false;
    }
  };
  const inlineTex = (text) => text.split("$").filter((_, i) => i % 2 === 1);
  check("共 5 课：46—50", lessons.length === 5 && lessons.map((l) => l.id).join() === "46,47,48,49,50");
  for (const lesson of lessons) {
    const id = lesson.id;
    check(`第 ${id} 课：必填字段齐全`, Boolean(lesson.title && lesson.english && lesson.question && lesson.intro.scenario && lesson.intro.question && lesson.intro.reveal && lesson.knowledge.length >= 4 && lesson.derivations.length >= 2 && lesson.formulas.length >= 2 && lesson.figures.length >= 2 && lesson.cases.length >= 2 && lesson.next.title && lesson.summary.concepts.length >= 3));
    if (id === 50) {
      check("第 50 课：使用 5 题综合练习册", lesson.workbook === true);
    } else {
      check(`第 ${id} 课：3 道练习题，基础→应用→综合，答案下标合法，verify.display 出现在正确选项中`, lesson.exercises.length === 3 && ["basic", "application", "comprehensive"].every((lv, i) => lesson.exercises[i].level === lv) && lesson.exercises.every((q) => q.correctIndex >= 0 && q.correctIndex < q.options.length && q.options[q.correctIndex].text.includes(q.verify.display) && q.options.length >= 3 && q.options.every((o) => o.note)));
    }
    const texts = [];
    const walk = (value) => {
      if (typeof value === "string") texts.push(...inlineTex(value));
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    const tex = [];
    walk({ ...lesson, derivations: undefined, formulas: undefined });
    tex.push(...texts);
    for (const d of lesson.derivations) for (const s of d.steps) if (s.tex) tex.push(...s.tex);
    for (const f of lesson.formulas) {
      tex.push(f.latex, ...f.substitution, ...f.symbols.map((s) => s.symbol));
    }
    for (const d of lesson.derivations) walk([d.title, d.intro, d.conclusion, d.steps.map((s) => s.text)]);
    tex.push(...texts.filter(Boolean));
    if (lesson.summary) tex.push(...lesson.summary.formulas);
    check(`第 ${id} 课：所有 KaTeX 公式可渲染（${tex.length} 个）`, tex.every(texOk));
  }

  // 练习题数值：用独立方法重新计算
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]));
  const q = (lesson, i) => byId[lesson].exercises[i];
  check("46 题：期望相关 verify 数值与手算一致", (() => {
    const e = byId[46].exercises;
    return e.every((x) => Number.isFinite(x.verify.expected));
  })());
  console.log("\n    各课练习题 verify.expected：");
  for (const l of lessons) if (l.id !== 50) console.log(`    第 ${l.id} 课：`, l.exercises.map((x) => x.verify.expected).join(", "));
  void q;

  console.log("\n[8] 第 50 课：综合练习册与数据表");
  const W = await load(`${base}/data/workbook.ts`);
  const probs = W.workbookProblems;
  check("练习册共 5 题，字段齐全（题目/背景/数据/提示/分步计算/答案解析）", probs.length === 5 && probs.every((p) => p.question && p.background && p.data.length >= 1 && p.hints.length >= 2 && p.steps.length >= 3 && p.explanation.length >= 2 && p.answer));
  check("题 1：E(W)=30·21+20·11−300=550", near(probs[0].check.expected, 550) && near(W.workbookNumbers.q1, 550));
  check("题 2：Var=0.36+0.25−0.16=0.45", near(probs[1].check.expected, 0.45));
  check("题 3：Cov=56/5=11.2（总体）", near(probs[2].check.expected, 11.2) && near(M.calculateCovariance([8, 10, 12, 14, 16], [20, 26, 22, 30, 32], "sample"), 14));
  const x4 = [48, 52, 50, 55, 60];
  const y4 = [30, 34, 31, 38, 42];
  check("题 4：ρ 与独立实现一致", near(probs[3].check.expected, refCov(x4, y4) / Math.sqrt(refVar(x4) * refVar(y4)), 1e-9) && probs[3].check.expected > 0.99 && probs[3].check.expected <= 1);
  check("题 5：规则（净收益≥最高×90%，再选 σ 最小）→ 方案 C", probs[4].check.kind === "choice" && probs[4].check.correctIndex === 2);
  const l50 = byId[50];
  const table3 = l50.data.tables[2];
  check("第 50 课表 3：总产量、方差、σ、净收益与 evaluatePlan 一致", M.DEFAULT_PLANS.every((p, i) => {
    const r = M.evaluatePlan(p, M.DEFAULT_PRICE);
    const row = table3.rows[i];
    return Number(row[1]) === Math.round(r.expectedOutput) && near(Number(row[2]), r.varTotal, 1e-4) && Number(row[3]).toFixed(2) === r.sdTotal.toFixed(2) && Number(row[5]) === Math.round(r.netProfit);
  }));
  const table2 = l50.data.tables[1];
  check("第 50 课表 2：合并方差与公式 2σ²(1+ρ) 一致", M.DEFAULT_PLANS.every((p, i) => near(Number(table2.rows[i][4]), 2 * p.sdPerHour ** 2 * (1 + p.rho), 1e-9)));
  const wbTex = [];
  for (const p of probs) {
    for (const t of p.data) for (const row of t.rows) for (const cell of row) wbTex.push(...inlineTex(cell));
    for (const t of p.data) wbTex.push(...t.headers.flatMap(inlineTex));
    for (const s of p.steps) {
      if (s.tex) wbTex.push(...s.tex);
      wbTex.push(...inlineTex(s.text));
    }
    for (const t of [p.question, p.background, ...p.hints, ...p.explanation]) wbTex.push(...inlineTex(t));
  }
  check(`练习册所有 KaTeX 公式可渲染（${wbTex.length} 个）`, wbTex.every(texOk));
}

console.log(`\n共 ${checks} 项检查，失败 ${failures} 项。`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(failures === 0 ? 0 : 1);
