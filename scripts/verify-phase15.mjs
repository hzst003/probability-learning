/**
 * 第 76–80 课（点估计 → P 值）数值与内容验证脚本。
 * 运行：node scripts/verify-phase15.mjs
 *
 * 参考值来自标准统计表（R 的 qnorm / qt / pnorm / pt，保留 9 位有效数字）。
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase15-"));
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

const base = "features/probability/phase15";
const R = await load("features/probability/phase14/utils/random.ts");
const D = await load(`${base}/utils/distributions.ts`);
const E = await load(`${base}/utils/estimation.ts`);
const C = await load(`${base}/utils/confidence-interval.ts`);
const H = await load(`${base}/utils/hypothesis-testing.ts`);
const PV = await load(`${base}/utils/p-value.ts`);
const L = fs.existsSync(`${base}/data/index.ts`) ? await load(`${base}/data/index.ts`) : null;

console.log("[1] 正态分布与临界值");
{
  check("z_0.95 = 1.644853627", close(D.normalQuantile(0.95), 1.644853627, 1e-8));
  check("z_0.975 = 1.959963985", close(D.normalQuantile(0.975), 1.959963985, 1e-8));
  check("z_0.995 = 2.575829304", close(D.normalQuantile(0.995), 2.575829304, 1e-8));
  check("P(Z>2) = 0.02275013195", close(D.normalUpperTail(2), 0.02275013195, 1e-10));
  check("P(Z>1.5) = 0.0668072013", close(D.normalUpperTail(1.5), 0.0668072013, 1e-9));
  check("P(Z>2.5) = 0.00620966532", close(D.normalUpperTail(2.5), 0.00620966532, 1e-10));
  check("P(Z>8) 相对精度", close(D.normalUpperTail(8) / 6.22096057e-16, 1, 1e-6));
  check("分位数非法输入 → NaN", Number.isNaN(D.normalQuantile(0)) && Number.isNaN(D.normalQuantile(1.2)));
}

console.log("\n[2] t 分布：CDF 与分位数");
{
  const qt = [
    [0.975, 1, 12.70620474],
    [0.975, 2, 4.30265273],
    [0.975, 5, 2.570581836],
    [0.975, 9, 2.262157163],
    [0.975, 29, 2.045229642],
    [0.975, 99, 1.984216952],
    [0.975, 499, 1.964729391],
    [0.95, 9, 1.833112933],
    [0.95, 29, 1.699127027],
    [0.995, 9, 3.249835542],
    [0.995, 29, 2.756385904],
    [0.9, 29, 1.311433647],
  ];
  for (const [p, df, ref] of qt) {
    check(`t(${p}, ${df}) = ${ref}`, close(D.tQuantile(p, df), ref, 2e-8 * Math.max(1, ref)), `${D.tQuantile(p, df)}`);
  }
  check("t 分位数对称 t(0.025,9) = −t(0.975,9)", close(D.tQuantile(0.025, 9), -2.262157163, 1e-8));
  const pt = [
    [2, 9, 0.9617236],
    [2.045229642, 29, 0.975],
    [1, 1, 0.75],
    [-1.5, 4, 0.1040000],
  ];
  for (const [t, df, ref] of pt) {
    check(`P(T_${df} ≤ ${t}) ≈ ${ref}`, close(D.tCdf(t, df), ref, 2e-6), `${D.tCdf(t, df)}`);
  }
  // 独立算法 1：ν = 3 的闭式解 F(t) = ½ + (θ + sinθ cosθ)/π，θ = arctan(t/√3)
  const cdf3 = (t) => {
    const th = Math.atan(t / Math.sqrt(3));
    return 0.5 + (th + Math.sin(th) * Math.cos(th)) / Math.PI;
  };
  check("ν=3 闭式解对照（多个 t）", [-4, -1, 0.3, 2, 10].every((t) => close(D.tCdf(t, 3), cdf3(t), 1e-13)));
  check("t(0.999, 3) 满足闭式 F = 0.999", close(cdf3(D.tQuantile(0.999, 3)), 0.999, 1e-13));
  // 独立算法 2：对 t 密度做 Simpson 数值积分
  const simpsonCdf = (t, df) => {
    const N = 20000;
    const h = t / N;
    let s = 0;
    for (let i = 0; i <= N; i += 1) s += (i === 0 || i === N ? 1 : i % 2 ? 4 : 2) * D.tPdf(i * h, df);
    return 0.5 + (s * h) / 3;
  };
  for (const [t, df] of [
    [3, 20],
    [1.5811388, 9],
    [2.5, 4],
    [0.7, 60],
  ]) {
    check(`P(T_${df} ≤ ${t}) 与数值积分一致`, close(D.tCdf(t, df), simpsonCdf(t, df), 1e-11), `${D.tCdf(t, df)} vs ${simpsonCdf(t, df)}`);
  }
  check("df→大时 t 接近 z", close(D.tUpperTail(1.96, 1e6), D.normalUpperTail(1.96), 1e-6));
  check("t 密度积分 = 1（ν=3）", (() => {
    let s = 0;
    const h = 0.001;
    for (let x = -200; x <= 200; x += h) s += D.tPdf(x, 3) * h;
    return close(s, 1, 2e-4);
  })());
  check("t 分位数/CDF 互逆", [3, 7, 15, 60].every((df) => [0.6, 0.9, 0.99, 0.9999].every((p) => close(D.tCdf(D.tQuantile(p, df), df), p, 1e-11))));
  check("非法自由度 → NaN", Number.isNaN(D.tQuantile(0.975, 0)) && Number.isNaN(D.tCdf(1, -2)));
  check("lnΓ(5) = ln 24", close(D.lnGamma(5), Math.log(24), 1e-12));
  check("lnΓ(0.5) = ln √π", close(D.lnGamma(0.5), 0.5 * Math.log(Math.PI), 1e-12));
}

console.log("\n[3] 第 76 课：点估计");
{
  const pop = E.generateLengths(10000, 100, 2, 76001);
  const par = E.populationParams(pop);
  check("总体 N=10000", par.N === 10000);
  check("总体均值≈100", Math.abs(par.mu - 100) < 0.08, `${par.mu}`);
  check("总体 σ≈2", Math.abs(par.sigma - 2) < 0.06, `${par.sigma}`);
  const est = E.pointEstimate([99.8, 100.4, 100.1, 99.9, 100.3], 100);
  check("x̄=100.1", close(est.xbar, 100.1, 1e-12));
  check("s²=0.065", close(est.s2, 0.065, 1e-12), `${est.s2}`);
  const sample = E.drawFromPopulation(pop, 100, R.createRng(1));
  check("无放回抽 100 件", sample.length === 100 && new Set(sample).size === 100);
  const rows = E.repeatedPointEstimates(pop, par.mu, 100, 3000, R.createRng(2));
  const sum = E.summarizeEstimates(rows);
  const se = E.finitePopulationSE(par.sigma, 100, 10000);
  check("x̄ 的平均≈μ（无偏）", Math.abs(sum.meanXbar - par.mu) < 4 * se / Math.sqrt(3000));
  check("x̄ 的标准差≈有限总体 SE", Math.abs(sum.sdXbar - se) / se < 0.05, `${sum.sdXbar} vs ${se}`);
  check("s² 的平均≈σ²", Math.abs(sum.meanS2 - par.variance) / par.variance < 0.02, `${sum.meanS2} vs ${par.variance}`);
  const cmp = E.compareEstimators(100, 2, 25, 4000, 7);
  check("三个估计量都近似无偏", cmp.every((r) => Math.abs(r.meanOfEstimates - 100) < 0.1));
  check("均值比中位数更有效", cmp[0].sdOfEstimates < cmp[1].sdOfEstimates);
  check("中位数比单件更有效", cmp[1].sdOfEstimates < cmp[2].sdOfEstimates);
  const v = E.varianceEstimatorAverages(100, 2, 5, 20000, 3);
  check("÷(n−1) 平均≈4", Math.abs(v.avgDivideByNMinus1 - 4) < 0.12);
  check("÷n 平均≈3.2", Math.abs(v.avgDivideByN - 3.2) < 0.1);
}

console.log("\n[4] 第 77 课：置信区间公式");
{
  const z = C.computeInterval({ xbar: 100, sd: 2, n: 100, confidence: 0.95, sigmaKnown: true });
  check("z 区间 SE=0.2", z.ok && close(z.se, 0.2, 1e-12));
  check("z 区间下限 99.608", z.ok && close(z.lower, 100 - 1.959963985 * 0.2, 1e-8), `${z.lower}`);
  check("z 区间上限 100.392", z.ok && close(z.upper, 100 + 1.959963985 * 0.2, 1e-8));
  const t = C.computeInterval({ xbar: 100, sd: 2, n: 10, confidence: 0.95, sigmaKnown: false });
  check("t 区间自由度 9", t.ok && t.df === 9);
  check("t 区间临界值 2.262157", t.ok && close(t.critical, 2.262157163, 1e-8));
  check("t 区间误差范围 1.43069", t.ok && close(t.margin, 2.262157163 * 2 / Math.sqrt(10), 1e-8), `${t.margin}`);
  const w90 = C.computeInterval({ xbar: 100, sd: 2, n: 30, confidence: 0.9, sigmaKnown: true });
  const w99 = C.computeInterval({ xbar: 100, sd: 2, n: 30, confidence: 0.99, sigmaKnown: true });
  check("置信水平越高越宽", w90.ok && w99.ok && w99.width > w90.width);
  const wn = [10, 30, 100, 500].map((n) => C.computeInterval({ xbar: 100, sd: 2, n, confidence: 0.95, sigmaKnown: true }).width);
  check("n 越大越窄", wn.every((w, i) => i === 0 || w < wn[i - 1]));
  check("n=1 时 t 区间报错", C.computeInterval({ xbar: 100, sd: 2, n: 1, confidence: 0.95, sigmaKnown: false }).ok === false);
  check("s≤0 报错", C.computeInterval({ xbar: 100, sd: 0, n: 10, confidence: 0.95, sigmaKnown: false }).ok === false);
  check("n 非整数报错", C.computeInterval({ xbar: 100, sd: 2, n: 10.5, confidence: 0.95, sigmaKnown: true }).ok === false);
  check("置信水平越界报错", C.computeInterval({ xbar: 100, sd: 2, n: 10, confidence: 1, sigmaKnown: true }).ok === false);
  const fromSample = C.intervalFromSample([98, 100, 102], 0.95, null);
  check("由样本求 t 区间：s=2, df=2", fromSample.ok && fromSample.df === 2 && close(fromSample.margin, 4.30265273 * 2 / Math.sqrt(3), 1e-7));
}

console.log("\n[5] 第 78 课：覆盖率模拟");
{
  for (const [conf, method, n] of [
    [0.95, "z", 30],
    [0.9, "z", 10],
    [0.99, "z", 100],
    [0.95, "t", 10],
    [0.95, "t", 30],
    [0.9, "t", 10],
  ]) {
    const rows = C.simulateCoverage(100, 2, n, conf, method, 20000, R.createRng(Math.round(conf * 1000) + n));
    const s = C.summarizeCoverage(rows);
    const sd = C.coverageRateSD(conf, 20000);
    check(`${method} 区间 n=${n} 置信 ${conf}：覆盖率≈${conf}`, Math.abs(s.rate - conf) < 4 * sd, `rate=${s.rate.toFixed(4)}`);
  }
  // 小样本若误用 z 临界值配 s，覆盖率会明显偏低（说明 t 分布的必要性）
  {
    const rng = R.createRng(42);
    let covered = 0;
    const reps = 20000;
    for (let r = 0; r < reps; r += 1) {
      const x = Array.from({ length: 5 }, () => R.normal(100, 2, rng));
      const m = x.reduce((a, b) => a + b, 0) / 5;
      const s = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / 4);
      const e = (1.959963985 * s) / Math.sqrt(5);
      if (m - e <= 100 && 100 <= m + e) covered += 1;
    }
    check("n=5 时误用 z·s 覆盖率明显 < 95%", covered / reps < 0.9, `${covered / reps}`);
  }
  const rows = C.simulateCoverage(100, 2, 30, 0.95, "z", 100, R.createRng(1));
  check("覆盖 + 未覆盖 = 总次数", C.summarizeCoverage(rows).covered + C.summarizeCoverage(rows).missed === 100);
  check("z 区间宽度恒为理论值", rows.every((r) => close(r.upper - r.lower, C.theoreticalZWidth(2, 30, 0.95), 1e-9)));
}

console.log("\n[6] 第 79 课：z 检验与 t 检验");
{
  const r1 = H.runTest({ mu0: 100, xbar: 100.5, sd: 2, n: 100, alpha: 0.05, direction: "right", sigmaKnown: true });
  check("引例 z=2.5", r1.ok && close(r1.stat, 2.5, 1e-12));
  check("引例 P=0.0062097", r1.ok && close(r1.p, 0.00620966532, 1e-10));
  check("引例拒绝 H₀", r1.ok && r1.reject);
  check("右侧临界值 1.644854", r1.ok && close(r1.critical.upper, 1.644853627, 1e-8) && r1.critical.lower === null);
  const two = H.runTest({ mu0: 100, xbar: 100.5, sd: 2, n: 100, alpha: 0.05, direction: "two", sigmaKnown: true });
  check("双侧 P = 2×右尾 = 0.0124193", two.ok && close(two.p, 0.01241933064, 1e-10));
  check("双侧临界值 ±1.959964", two.ok && close(two.critical.upper, 1.959963985, 1e-8) && close(two.critical.lower, -1.959963985, 1e-8));
  const left = H.runTest({ mu0: 100, xbar: 100.5, sd: 2, n: 100, alpha: 0.05, direction: "left", sigmaKnown: true });
  check("左侧 P = Φ(2.5) = 0.99379", left.ok && close(left.p, 1 - 0.00620966532, 1e-10) && !left.reject);
  const t = H.runTest({ mu0: 100, xbar: 101, sd: 2, n: 10, alpha: 0.05, direction: "right", sigmaKnown: false });
  check("t 检验 df=9", t.ok && t.df === 9);
  check("t 统计量 = 1.5811", t.ok && close(t.stat, 1 / (2 / Math.sqrt(10)), 1e-12));
  check("t 检验 P = P(T₉ ≥ 1.5811) ≈ 0.0741524", t.ok && close(t.p, 0.0741523537, 1e-9), `${t.ok && t.p}`);
  check("t 检验临界值 t(0.95,9)=1.833113", t.ok && close(t.critical.upper, 1.833112933, 1e-8));
  check("P≤α ⇔ 统计量落入拒绝域（大量随机检验）", (() => {
    const rng = R.createRng(9);
    for (let i = 0; i < 3000; i += 1) {
      const dir = ["left", "right", "two"][i % 3];
      const sigmaKnown = i % 2 === 0;
      const n = 2 + (i % 50);
      const res = H.runTest({ mu0: 0, xbar: (rng() - 0.5) * 3, sd: 0.5 + rng() * 2, n, alpha: [0.01, 0.05, 0.1][i % 3], direction: dir, sigmaKnown });
      if (!res.ok || res.reject !== H.inRejectionRegion(res.stat, res.critical)) return false;
    }
    return true;
  })());
  check("非法输入报错", !H.runTest({ mu0: 100, xbar: 100, sd: -1, n: 10, alpha: 0.05, direction: "two", sigmaKnown: true }).ok);
  check("α 越界报错", !H.runTest({ mu0: 100, xbar: 100, sd: 1, n: 10, alpha: 0, direction: "two", sigmaKnown: true }).ok);

  // 第一类错误：H₀ 为真时拒绝比例≈α
  for (const [method, dir, n, alpha] of [
    ["z", "right", 30, 0.05],
    ["z", "two", 10, 0.1],
    ["t", "two", 10, 0.05],
    ["t", "left", 5, 0.1],
  ]) {
    const sims = H.simulateTests(100, 100, 2, n, alpha, dir, method, 20000, R.createRng(n * 7 + Math.round(alpha * 100)));
    const rate = sims.filter((s) => s.reject).length / sims.length;
    const sd = Math.sqrt((alpha * (1 - alpha)) / 20000);
    check(`H₀ 真（${method}, ${dir}, n=${n}）：拒绝率≈α=${alpha}`, Math.abs(rate - alpha) < 4 * sd, `rate=${rate}`);
    const theo = H.theoreticalRejectionProb(100, 100, 2, n, alpha, dir, method);
    check(`  理论拒绝概率 = α`, close(theo, alpha, 1e-6), `${theo}`);
  }
  // 功效：z 检验闭式解对照
  const powZ = H.theoreticalRejectionProb(100.5, 100, 2, 100, 0.05, "right", "z");
  check("z 检验功效 = P(Z > 1.6449 − 2.5) = 0.80376", close(powZ, D.normalUpperTail(1.644853627 - 2.5), 1e-9), `${powZ}`);
  for (const [mu, n, dir] of [
    [101, 10, "right"],
    [100.8, 30, "two"],
    [99.5, 20, "left"],
  ]) {
    const theo = H.theoreticalRejectionProb(mu, 100, 2, n, 0.05, dir, "t");
    const sims = H.simulateTests(mu, 100, 2, n, 0.05, dir, "t", 20000, R.createRng(n + 1000));
    const rate = sims.filter((s) => s.reject).length / sims.length;
    const sd = Math.sqrt((theo * (1 - theo)) / 20000);
    check(`t 检验功效（非中心 t 积分）μ=${mu}, n=${n}, ${dir}：理论 ${theo.toFixed(4)} ≈ 模拟 ${rate.toFixed(4)}`, Math.abs(rate - theo) < 4 * sd);
  }
  check("df 很大时 t 功效 → z 功效", close(H.theoreticalRejectionProb(100.2, 100, 2, 500, 0.05, "right", "t"), H.theoreticalRejectionProb(100.2, 100, 2, 500, 0.05, "right", "z"), 3e-3));
}

console.log("\n[7] 第 80 课：P 值");
{
  const r = PV.pValueSteps(100, 100.4, 2, 100, 0.05, "right", null);
  check("案例 z = 2", close(r.stat, 2, 1e-12));
  check("案例 P = 0.02275", close(r.p, 0.02275013195, 1e-10));
  check("案例拒绝 H₀", r.reject);
  check("6 个步骤", r.steps.length === 6);
  check("步骤 KaTeX 可解析", r.steps.every((s) => {
    try {
      katex.renderToString(s.tex, { throwOnError: true });
      return true;
    } catch {
      return false;
    }
  }));
  const rt = PV.pValueSteps(100, 100.4, 2, 100, 0.05, "two", 99);
  check("t 版本步骤可解析", rt.steps.every((s) => { try { katex.renderToString(s.tex, { throwOnError: true }); return true; } catch { return false; } }));
  check("决策表：0.001/0.05 拒绝", PV.DECISION_CASES[0].reject === true);
  check("决策表：0.020/0.05 拒绝", PV.DECISION_CASES[1].reject === true);
  check("决策表：0.080/0.05 不拒绝", PV.DECISION_CASES[2].reject === false);
  check("决策表：0.080/0.10 拒绝", PV.DECISION_CASES[3].reject === true);
  check("P = α 时拒绝（P ≤ α）", PV.decide(0.05, 0.05));
  // 实际意义：差异 0.05 mm，n = 40000 → 高度显著
  const big = H.runTest({ mu0: 100, xbar: 100.05, sd: 2, n: 40000, alpha: 0.05, direction: "two", sigmaKnown: true });
  check("微小差异 + 超大样本仍显著（z=5）", big.ok && close(big.stat, 5, 1e-9) && big.p < 1e-6);
  const pVsN = [25, 100, 400].map((n) => H.runTest({ mu0: 100, xbar: 100.3, sd: 2, n, alpha: 0.05, direction: "right", sigmaKnown: true }).p);
  check("同样差异 0.3，n 越大 P 越小", pVsN.every((p, i) => i === 0 || p < pVsN[i - 1]));
}

console.log("\n[8] 课程内容：KaTeX 可解析、练习答案与独立计算一致");
if (!L) {
  check("课程数据存在", false);
} else {
  const lessons = L.phase15Lessons;
  check("共 5 课 76–80", lessons.map((l) => l.id).join() === "76,77,78,79,80");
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

  // 练习答案用独立算法重算
  const ex = Object.fromEntries(lessons.flatMap((l) => l.exercises.map((e) => [e.id, e.verify.expected])));
  const r2 = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  check("e76-1 x̄", close(ex["e76-1"], E.pointEstimate([100.4, 99.6, 100.2, 100.0, 99.8], 0).xbar, 1e-9));
  check("e76-2 s²", close(ex["e76-2"], E.pointEstimate([98, 100, 102, 100], 0).s2, 1e-9));
  check("e76-3 SE", close(ex["e76-3"], 2 / Math.sqrt(400), 1e-9));
  check("e77-1 误差范围", close(ex["e77-1"], r2(D.normalQuantile(0.975) * 2 / 10, 3), 1e-9));
  check("e77-2 t 临界值", close(ex["e77-2"], r2(D.tQuantile(0.975, 15), 3), 1e-9));
  check("e77-3 样本量", ex["e77-3"] === Math.ceil((D.normalQuantile(0.975) * 2 / 0.2) ** 2));
  check("e78-2 期望覆盖数", ex["e78-2"] === 200 * 0.9);
  check("e78-3 覆盖比例", close(ex["e78-3"], 0.94, 1e-12));
  check("e79-1 z", close(ex["e79-1"], (100.6 - 100) / (2 / Math.sqrt(64)), 1e-9));
  check("e79-2 t", close(ex["e79-2"], r2((101.2 - 100) / (3 / Math.sqrt(16)), 2), 1e-9));
  check("e80-1 P", close(ex["e80-1"], r2(D.normalUpperTail(1.5), 4), 1e-9));
  check("e80-3 双侧 P", close(ex["e80-3"], r2(2 * D.normalUpperTail(2), 4), 1e-9));
  check("e79-3 第一类错误次数", ex["e79-3"] === 1000 * 0.05);
  check("e78-1 置信水平", ex["e78-1"] === 0.95);
}

console.log("\n[9] 课程文案中的数字");
{
  const r = (v, d) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);
  // 第 76 课表 2
  const ten = [100.5, 99.8, 101.2, 100.9, 99.4, 100.3, 98.6, 99.9, 100.7, 100.7];
  const est = E.pointEstimate(ten, 100);
  check("76 表 2：x̄ = 100.2", r(est.xbar, 1) === "100.2");
  check("76 表 2：s² = 0.6156", r(est.s2, 4) === "0.6156");
  check("76 表 2：s = 0.7846", r(est.s, 4) === "0.7846");
  // 第 77 课表 1、2
  const z = [0.9, 0.95, 0.99].map((c) => D.normalQuantile(1 - (1 - c) / 2));
  check("77 表 1 临界值 1.645/1.960/2.576", z.map((v) => r(v, 3)).join() === "1.645,1.960,2.576");
  check("77 表 1 误差范围 0.329/0.392/0.515", z.map((v) => r(v * 0.2, 3)).join() === "0.329,0.392,0.515");
  check("77 表 2 t 临界值", [4, 9, 15, 29, 99].map((df) => r(D.tQuantile(0.975, df), 3)).join() === "2.776,2.262,2.131,2.045,1.984");
  check("77 表 2 宽出比例", [4, 9, 15, 29, 99].map((df) => r((D.tQuantile(0.975, df) / z[1] - 1) * 100, 1)).join() === "41.7,15.4,8.7,4.4,1.2");
  check("77 t 区间 n=16 半宽 1.066", r(D.tQuantile(0.975, 15) * 0.5, 3) === "1.066");
  // 第 78 课表 2
  check("78 表 2 宽度 1.201/1.431/1.881", [0.9, 0.95, 0.99].map((c) => r(C.theoreticalZWidth(2, 30, c), 3)).join() === "1.201,1.431,1.881");
  check("78 覆盖比例 SD 0.0218/0.0069", r(C.coverageRateSD(0.95, 100), 4) === "0.0218" && r(C.coverageRateSD(0.95, 1000), 4) === "0.0069");
  // 第 79 课
  check("79 t(0.95,15) = 1.753", r(D.tQuantile(0.95, 15), 3) === "1.753");
  check("79 P(T15 ≥ 1.6) = 0.0652", r(D.tUpperTail(1.6, 15), 4) === "0.0652");
  const pw = [10, 30, 50, 100].map((n) => r(H.theoreticalRejectionProb(100.5, 100, 2, n, 0.05, "right", "z"), 3));
  check("79 表 3 功效 0.196/0.391/0.549/0.804", pw.join() === "0.196,0.391,0.549,0.804", pw.join());
  check("79 表 2 双侧 0.0124 / 左侧 0.9938", r(2 * D.normalUpperTail(2.5), 4) === "0.0124" && r(D.standardCdf(2.5), 4) === "0.9938");
  // 第 80 课
  check("80 P(Z≥0.75) = 0.2266", r(D.normalUpperTail(0.75), 4) === "0.2266");
  check("80 P(Z≥3) = 0.00135", r(D.normalUpperTail(3), 5) === "0.00135");
  check("80 P(Z≥6) ≈ 9.9e-10", D.normalUpperTail(6).toExponential(1) === "9.9e-10");
  check("80 z_0.01 = 2.326", r(D.normalQuantile(0.99), 3) === "2.326");
  check("80 Φ(2) = 0.97725", r(D.standardCdf(2), 5) === "0.97725");
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
process.exit(failures > 0 ? 1 : 0);
