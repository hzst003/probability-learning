/**
 * 第 86–90 课（一元回归 → 统计模型综合应用）数值与内容验证脚本。
 * 运行：node scripts/verify-phase17.mjs
 *
 * 参考值：闭式解、独立实现的正规方程（高斯消元）、教材中手算的数字。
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase17-"));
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

/** 独立实现：正规方程 + 高斯消元（只用于对照） */
function normalEquations(cols, y) {
  const n = y.length;
  const X = Array.from({ length: n }, (_, i) => [1, ...cols.map((c) => c[i])]);
  const p = X[0].length;
  const A = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => X.reduce((s, r) => s + r[a] * r[b], 0)));
  const v = Array.from({ length: p }, (_, a) => X.reduce((s, r, i) => s + r[a] * y[i], 0));
  for (let c = 0; c < p; c += 1) {
    let piv = c;
    for (let r = c + 1; r < p; r += 1) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    [v[c], v[piv]] = [v[piv], v[c]];
    for (let r = c + 1; r < p; r += 1) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < p; k += 1) A[r][k] -= f * A[c][k];
      v[r] -= f * v[c];
    }
  }
  const b = new Array(p).fill(0);
  for (let r = p - 1; r >= 0; r -= 1) {
    let s = v[r];
    for (let k = r + 1; k < p; k += 1) s -= A[r][k] * b[k];
    b[r] = s / A[r][r];
  }
  return b;
}

const base = "features/probability/phase17";
const R = await load(`${base}/utils/regression.ts`);
const D = await load("features/probability/phase16/utils/statistical-distributions.ts");
const L = await load(`${base}/data/index.ts`);

const x86 = [1, 2, 3, 4, 5, 6, 7, 8];
const y86 = [105, 118, 130, 142, 155, 169, 180, 195];

console.log("[1] 一元回归（第 86 课）");
{
  const f = R.simpleRegression(x86, y86);
  check("x̄ = 4.5，ȳ = 149.25", f.meanX === 4.5 && f.meanY === 149.25);
  check("Sxy = 535，Sxx = 42，Syy = 6819.5", close(f.sxy, 535, 1e-9) && close(f.sxx, 42, 1e-9) && close(f.syy, 6819.5, 1e-9));
  check("b₁ = 535/42", close(f.slope, 535 / 42, 1e-12));
  check("b₀ = 149.25 − b₁·4.5", close(f.intercept, 149.25 - (535 / 42) * 4.5, 1e-12));
  check("残差和 = 0", close(f.residuals.reduce((a, b) => a + b, 0), 0, 1e-9));
  check("SSE = Syy − Sxy²/Sxx = 4.619", close(f.sse, 6819.5 - 535 ** 2 / 42, 1e-9) && fx(f.sse, 3) === "4.619");
  check("R² = 0.9993", fx(f.r2, 4) === "0.9993");
  check("s = 0.877", fx(f.s, 3) === "0.877");
  check("拟合值 104.667 … 193.833", f.fitted.map((v) => fx(v, 3)).join() === "104.667,117.405,130.143,142.881,155.619,168.357,181.095,193.833");
  check("残差 0.333 … 1.167", f.residuals.map((v) => fx(v, 3)).join() === "0.333,0.595,-0.143,-0.881,-0.619,0.643,-1.095,1.167");
  const p10 = R.predictSimple(f, 10);
  check("x = 10 预测 219.31，外推", fx(p10.yHat, 2) === "219.31" && p10.extrapolation);
  check("x = 10 预测区间 [216.4, 222.2]", fx(p10.pi[0], 1) === "216.4" && fx(p10.pi[1], 1) === "222.2");
  check("t₀.₀₂₅(6) = 2.446912", close(p10.tCrit, 2.446911851, 1e-8));
  check("x = 6.5 为内插", R.predictSimple(f, 6.5).extrapolation === false);
  check("x 全相同报错", R.simpleRegression([2, 2, 2], [1, 2, 3]).ok === false);
  check("只有 1 个点报错", R.simpleRegression([1], [2]).ok === false);
  check("长度不等报错", R.simpleRegression([1, 2], [1]).ok === false);
  const ols1 = R.ols([x86], y86, ["x"]);
  check("QR 一元回归 = 闭式解", close(ols1.coef[1].estimate, f.slope, 1e-10) && close(ols1.coef[0].estimate, f.intercept, 1e-9));
  check("一元：斜率 t² = F", close(ols1.coef[1].t ** 2, ols1.fStat, 1e-6));
}

console.log("\n[2] 最小二乘（第 87 课）");
{
  const xs = [1, 2, 3];
  const ys = [3, 5, 8];
  const f = R.simpleRegression(xs, ys);
  check("b₁ = 2.5，b₀ = 1/3", close(f.slope, 2.5, 1e-12) && close(f.intercept, 1 / 3, 1e-12));
  check("SSE = 1/6", close(f.sse, 1 / 6, 1e-12));
  check("Syy = 38/3", close(f.syy, 38 / 3, 1e-12));
  check("ŷ = 1 + 2x 的 SSE = 1", close(R.sseForLine(xs, ys, 1, 2), 1, 1e-12));
  check("ŷ = 2.5x 的 SSE = 0.5", close(R.sseForLine(xs, ys, 0, 2.5), 0.5, 1e-12));
  check("R² = 0.98684", fx(f.r2, 5) === "0.98684");
  // SSE 分解恒等式
  let maxErr = 0;
  for (const [b0, b1] of [[1, 2], [0, 2.5], [-3, 4], [5, -1], [0.2, 2.7]]) {
    const lhs = R.sseForLine(xs, ys, b0, b1);
    const rhs = f.sse + 3 * (f.meanY - b0 - b1 * f.meanX) ** 2 + f.sxx * (b1 - f.slope) ** 2;
    maxErr = Math.max(maxErr, Math.abs(lhs - rhs));
  }
  check("SSE 分解恒等式对任意直线成立", maxErr < 1e-10);
  let worse = 0;
  for (let k = 0; k < 20000; k += 1) {
    const b0 = -10 + 20 * Math.random();
    const b1 = -5 + 10 * Math.random();
    if (R.sseForLine(xs, ys, b0, b1) < f.sse - 1e-12) worse += 1;
  }
  check("20000 条随机直线无一 SSE 更小", worse === 0);
  const e1 = R.simpleRegression([1, 2, 3], [2, 4, 5]);
  check("e87-1：b₁ = 1.5，Sxy = 3", close(e1.slope, 1.5, 1e-12) && close(e1.sxy, 3, 1e-12) && fx(e1.intercept, 3) === "0.667");
}

console.log("\n[3] 多元回归与 QR（第 88 课）");
{
  const ad = [10, 15, 20, 25, 30, 35, 40, 45];
  const price = [50, 48, 45, 50, 42, 40, 45, 38];
  const staff = [5, 6, 7, 8, 9, 10, 11, 12];
  const sales = [120, 145, 175, 185, 225, 250, 265, 310];
  check("教材数据：人员 = 3 + 广告/5", staff.every((s, i) => s === 3 + ad[i] / 5));
  const full = R.ols([ad, price, staff], sales, ["广告", "价格", "人员"]);
  check("秩 = 3，剔除“人员”", full.rank === 3 && full.dropped.join() === "人员" && full.coef[3].estimate === null);
  const ref = normalEquations([ad, price], sales);
  check("QR 系数 = 正规方程（广告 + 价格）", ref.every((b, k) => close(full.coef[k].estimate, b, 1e-8)), ref.join());
  check("b₁ = 253025/55550", close(full.coef[1].estimate, 253025 / 55550, 1e-10));
  check("b₂ = −128375/55550", close(full.coef[2].estimate, -128375 / 55550, 1e-10));
  check("b₀ = 187.53", fx(full.coef[0].estimate, 2) === "187.53");
  check("R² = 0.9979，调整后 0.9971", fx(full.r2, 4) === "0.9979" && fx(full.adjR2, 4) === "0.9971");
  check("RMSE = 2.752，MAE = 2.055", fx(full.rmse, 3) === "2.752" && fx(full.mae, 3) === "2.055");
  check("SSE = 60.61，SST = 29021.9", fx(full.sse, 2) === "60.61" && fx(full.sst, 1) === "29021.9", `${full.sse} ${full.sst}`);
  check("拟合值（2 位）", full.fitted.map((v) => fx(v, 2)).join() === "117.53,144.93,174.64,185.86,227.12,254.51,265.73,304.68", full.fitted.map((v) => fx(v, 2)).join());
  check("残差（2 位）", full.residuals.map((v) => fx(v, 2)).join() === "2.47,0.07,0.36,-0.86,-2.12,-4.51,-0.73,5.32", full.residuals.map((v) => fx(v, 2)).join());
  check("系数表：SE / t / P", fx(full.coef[0].se, 2) === "25.45" && fx(full.coef[1].se, 3) === "0.176" && fx(full.coef[2].se, 3) === "0.479" && fx(full.coef[1].t, 2) === "25.92" && fx(full.coef[2].t, 2) === "-4.83" && fx(full.coef[2].p, 4) === "0.0048" && full.coef[1].p.toExponential(1) === "1.6e-6");
  check("置信区间", fx(full.coef[1].ci[0], 2) === "4.10" && fx(full.coef[1].ci[1], 2) === "5.01" && fx(full.coef[2].ci[0], 2) === "-3.54" && fx(full.coef[2].ci[1], 2) === "-1.08");
  // 独立核对 SE：σ² (XᵀX)⁻¹ 的对角元（2×2 中心化公式）
  const Saa = 1050;
  const Spp = 141.5;
  const Sap = -305;
  const det = Saa * Spp - Sap * Sap;
  check("Var(b₁) = σ²·Spp/det", close(full.coef[1].se ** 2, full.sigma ** 2 * (Spp / det), 1e-10));
  const simple = [ad, price, staff].map((c) => R.simpleRegression(c, sales));
  check("一元：广告 5.226 / 价格 −12.129 / 人员 26.131", fx(simple[0].slope, 3) === "5.226" && fx(simple[1].slope, 3) === "-12.129" && fx(simple[2].slope, 3) === "26.131");
  check("一元 R²：0.988 / 0.717 / 0.988", [0.988, 0.717, 0.988].every((v, k) => fx(simple[k].r2, 3) === String(v)));
  const pr = R.predictOls(full, [30, 45, 9]);
  check("预测 (30, 45) = 220.18", fx(pr.yHat, 2) === "220.18");
  check("预测 = 手算", close(pr.yHat, full.coef[0].estimate + 30 * full.coef[1].estimate + 45 * full.coef[2].estimate, 1e-9));
  const v = R.vifs([ad, price, staff]);
  check("完全共线 VIF = ∞（广告、人员）", v[0] === Infinity && v[2] === Infinity && Number.isFinite(v[1]));
  check("VIF(广告, 价格) = 1/(1 − r²)", close(R.vifs([ad, price])[0], 1 / (1 - Sap ** 2 / (Saa * Spp)), 1e-9));
  // 随机满秩数据：QR = 正规方程，杠杆值之和 = p
  const rng = (() => {
    let s = 12345;
    return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  })();
  const n = 30;
  const c1 = Array.from({ length: n }, () => rng() * 10);
  const c2 = Array.from({ length: n }, () => rng() * 5);
  const c3 = c1.map((v2, i) => v2 * 0.5 + c2[i] + rng());
  const yy = c1.map((v2, i) => 3 + 2 * v2 - c2[i] + 0.5 * c3[i] + rng() * 2);
  const fr = R.ols([c1, c2, c3], yy, ["a", "b", "c"]);
  const nr = normalEquations([c1, c2, c3], yy);
  check("随机数据：QR = 正规方程", nr.every((b, k) => close(fr.coef[k].estimate, b, 1e-8)));
  check("杠杆值之和 = 参数个数", close(fr.leverage.reduce((a, b) => a + b, 0), 4, 1e-9));
  check("残差与每个自变量正交", [c1, c2, c3].every((c) => close(c.reduce((s, v2, i) => s + v2 * fr.residuals[i], 0), 0, 1e-8)));
  check("F 的 P 值 = fUpperTail", close(fr.fP, D.fUpperTail(fr.fStat, 3, n - 4), 1e-12));
  check("n ≤ p 报错", R.ols([[1, 2, 3], [2, 1, 5]], [1, 2, 3], ["a", "b"]).ok === false);
  check("非法数值报错", R.ols([[1, Number.NaN, 3]], [1, 2, 3], ["a"]).ok === false);
  check("e88-2 调整后 R²", close(1 - 0.1 * (19 / 16), 0.88125, 1e-12));
}

console.log("\n[4] 残差诊断（第 89 课）");
{
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const y = [81, 110, 125, 139, 153, 171, 178, 181, 185, 191, 189, 185];
  const lin = R.ols(R.polynomialColumns(x, 1), y, ["x"]);
  const sl = R.simpleRegression(x, y);
  check("直线：97.38 + 9.224x", fx(sl.intercept, 2) === "97.38" && fx(sl.slope, 3) === "9.224");
  check("直线 R² 0.850，调整后 0.835，σ̂ 14.64", fx(lin.r2, 3) === "0.850" && fx(lin.adjR2, 3) === "0.835" && fx(lin.sigma, 2) === "14.64");
  check("直线 SSE = 2142.5", fx(lin.sse, 1) === "2142.5");
  check("残差表（2 位）", lin.residuals.map((v) => fx(v, 2)).join() === "-25.60,-5.83,-0.05,4.73,9.50,18.28,16.05,9.83,4.61,1.38,-9.84,-23.06", lin.residuals.map((v) => fx(v, 2)).join());
  check("拟合值表（2 位）", lin.fitted.map((v) => fx(v, 2)).join() === "106.60,115.83,125.05,134.27,143.50,152.72,161.95,171.17,180.39,189.62,198.84,208.06", lin.fitted.map((v) => fx(v, 2)).join());
  const h1 = 1 / 12 + (1 - 6.5) ** 2 / 143;
  check("杠杆值 h₁ = 1/n + (x − x̄)²/Sxx", close(lin.leverage[0], h1, 1e-12));
  const dl = R.diagnose(lin, R.polynomialColumns(x, 1));
  check("标准化残差（2 位）", dl.standardized.map((v) => fx(v, 2)).join() === "-2.08,-0.45,0.00,0.35,0.68,1.31,1.15,0.71,0.34,0.10,-0.76,-1.88", dl.standardized.map((v) => fx(v, 2)).join());
  check("Cook 距离（3 位）", dl.cooks.map((v) => fx(v, 3)).join() === "0.907,0.030,0.000,0.009,0.026,0.079,0.061,0.028,0.008,0.001,0.085,0.736", dl.cooks.map((v) => fx(v, 3)).join());
  let num = 0;
  for (let i = 1; i < 12; i += 1) num += (lin.residuals[i] - lin.residuals[i - 1]) ** 2;
  check("DW = 0.43（独立计算）", close(dl.dw, num / lin.sse, 1e-12) && fx(dl.dw, 2) === "0.43");
  check("BP：LM = 0.028，P = 0.868", fx(dl.bp.lm, 3) === "0.028" && fx(dl.bp.p, 3) === "0.868");
  check("BP P = χ²(1) 右尾", close(dl.bp.p, D.chiSquareUpperTail(dl.bp.lm, 1), 1e-14));
  check("异常点：第 1 天；强影响：第 1、12 天", dl.outliers.join() === "0" && dl.influential.join() === "0,11");
  const mf = lin.fitted.reduce((a, b) => a + b, 0) / 12;
  const aux = R.ols([lin.fitted.map((f) => (f - mf) ** 2)], lin.residuals, ["c"]);
  check("弯曲检验 P = 1.0e-8", aux.coef[1].p.toExponential(1) === "1.0e-8");
  const quad = R.ols([x, x.map((v) => v * v)], y, ["x", "x2"]);
  const quadC = R.ols(R.polynomialColumns(x, 2), y, ["x", "x2"]);
  const nq = normalEquations([x, x.map((v) => v * v)], y);
  check("二次：59.59 + 25.419x − 1.2458x²（= 正规方程）", fx(quad.coef[0].estimate, 2) === "59.59" && fx(quad.coef[1].estimate, 3) === "25.419" && fx(quad.coef[2].estimate, 4) === "-1.2458" && nq.every((b, k) => close(quad.coef[k].estimate, b, 1e-7)));
  check("中心化与否拟合值相同", quad.fitted.every((v, i) => close(v, quadC.fitted[i], 1e-8)));
  check("二次 R² 0.995，调整后 0.994，σ̂ 2.81", fx(quadC.r2, 3) === "0.995" && fx(quadC.adjR2, 3) === "0.994" && fx(quadC.sigma, 2) === "2.81");
  check("二次 b₂ 的 P = 5.8e-8", quadC.coef[2].p.toExponential(1) === "5.8e-8");
  const dq = R.diagnose(quadC, R.polynomialColumns(x, 2));
  check("二次 DW = 2.21", fx(dq.dw, 2) === "2.21");
  check("二次残差（2 位）", quadC.residuals.map((v) => fx(v, 2)).join() === "-2.76,4.55,0.37,-2.33,-2.54,3.74,1.52,-2.21,-2.45,1.80,0.54,-0.23", quadC.residuals.map((v) => fx(v, 2)).join());
  check("13 小时预测：直线 217.3，二次 179.5", fx(sl.intercept + 13 * sl.slope, 1) === "217.3" && fx(R.predictOls(quadC, R.polynomialRow(13, x, 2)).yHat, 1) === "179.5");
  const pr = [100, 120, 140, 160];
  const ac = [103, 118, 145, 158];
  const e = ac.map((a, i) => a - pr[i]);
  check("入门：残差 3, −2, 5, −2；SSE 42；RMSE 3.24", e.join() === "3,-2,5,-2" && e.reduce((s, v) => s + v * v, 0) === 42 && fx(Math.sqrt(42 / 4), 2) === "3.24");
  check("QQ 临界值插值 n = 12", close(R.qqCriticalCorrelation(12), 0.926, 1e-12) && R.qqCriticalCorrelation(20) === 0.95);
}

console.log("\n[5] 综合应用（第 90 课）");
{
  const W = [[11.5, 18, 4, 177], [10.5, 30, 4, 166], [9, 25, 4, 147], [8, 23, 4, 125], [10.5, 20, 2, 157], [9, 22, 2, 133], [7, 22, 7, 131], [6.5, 28, 5, 115], [7.5, 27, 2, 128], [9, 28, 1, 142], [6.5, 30, 4, 106], [8, 20, 6, 134], [11, 22, 4, 163], [8, 23, 3, 127], [9.5, 27, 6, 148], [9, 27, 3, 144], [6.5, 18, 3, 117], [11, 21, 1, 149], [10.5, 21, 2, 154], [9.5, 22, 4, 151]];
  const col = (j) => W.map((r) => r[j]);
  const Y = col(3);
  const lessonTable = L.phase17Lessons.find((l) => l.id === 90).data.tables[0].rows;
  const fromTable = lessonTable.flatMap((r) => [r.slice(1, 5), r.slice(6, 10)]).map((r) => r.map(Number));
  const ordered = [...fromTable.filter((_, i) => i % 2 === 0), ...fromTable.filter((_, i) => i % 2 === 1)];
  check("教材表 1 与数据一致", JSON.stringify(ordered) === JSON.stringify(W));
  check("相关系数 0.940 / −0.254 / −0.117 / −0.317", fx(R.correlation(col(0), Y), 3) === "0.940" && fx(R.correlation(col(1), Y), 3) === "-0.254" && fx(R.correlation(col(2), Y), 3) === "-0.117" && fx(R.correlation(col(0), col(2)), 3) === "-0.317");
  const m3 = R.ols([col(0), col(1), col(2)], Y, ["h", "t", "e"]);
  check("三变量：29.98 / 11.457 / 0.031 / 2.262", fx(m3.coef[0].estimate, 2) === "29.98" && fx(m3.coef[1].estimate, 3) === "11.457" && fx(m3.coef[2].estimate, 3) === "0.031" && fx(m3.coef[3].estimate, 3) === "2.262");
  check("温度 P = 0.933，CI [−0.73, 0.79]", fx(m3.coef[2].p, 3) === "0.933" && fx(m3.coef[2].ci[0], 2) === "-0.73" && fx(m3.coef[2].ci[1], 2) === "0.79");
  const m2 = R.ols([col(0), col(2)], Y, ["h", "e"]);
  check("最终模型：30.890 + 11.437h + 2.260e", fx(m2.coef[0].estimate, 3) === "30.890" && fx(m2.coef[1].estimate, 3) === "11.437" && fx(m2.coef[2].estimate, 3) === "2.260");
  check("SE 8.770 / 0.824 / 0.810", fx(m2.coef[0].se, 3) === "8.770" && fx(m2.coef[1].se, 3) === "0.824" && fx(m2.coef[2].se, 3) === "0.810");
  check("t 3.52 / 13.88 / 2.79", fx(m2.coef[0].t, 2) === "3.52" && fx(m2.coef[1].t, 2) === "13.88" && fx(m2.coef[2].t, 2) === "2.79");
  check("P 0.0026 / 1.0e-10 / 0.0126", fx(m2.coef[0].p, 4) === "0.0026" && m2.coef[1].p.toExponential(1) === "1.0e-10" && fx(m2.coef[2].p, 4) === "0.0126");
  check("CI [12.39,49.39] [9.70,13.17] [0.55,3.97]", [m2.coef[0].ci, m2.coef[1].ci, m2.coef[2].ci].map((c) => `${fx(c[0], 2)},${fx(c[1], 2)}`).join(";") === "12.39,49.39;9.70,13.17;0.55,3.97");
  check("R² 0.920，调整后 0.911，σ̂ 5.49", fx(m2.r2, 3) === "0.920" && fx(m2.adjR2, 3) === "0.911" && fx(m2.sigma, 2) === "5.49");
  check("F = 97.83，P = 4.7e-10，SSR = 5886.7，SSE = 511.5", fx(m2.fStat, 2) === "97.83" && m2.fP.toExponential(1) === "4.7e-10" && fx(m2.ssr, 1) === "5886.7" && fx(m2.sse, 1) === "511.5", `${m2.fStat} ${m2.fP} ${m2.ssr} ${m2.sse}`);
  check("F = (SSR/2)/(SSE/17)", close(m2.fStat, m2.ssr / 2 / (m2.sse / 17), 1e-9));
  const loocv = (vars) => {
    const f = R.ols(vars.map(col), Y, vars.map(String));
    const press = f.residuals.reduce((s, e, i) => s + (e / (1 - f.leverage[i])) ** 2, 0);
    return { f, cv: Math.sqrt(press / f.n), aic: f.n * Math.log(f.sse / f.n) + 2 * f.rank };
  };
  // 留一交叉验证：用真正的“删一个再拟合”独立核对 PRESS 公式
  {
    let s = 0;
    for (let i = 0; i < W.length; i += 1) {
      const rows = W.filter((_, k) => k !== i);
      const f = R.ols([rows.map((r) => r[0]), rows.map((r) => r[2])], rows.map((r) => r[3]), ["h", "e"]);
      const pred = f.coef[0].estimate + f.coef[1].estimate * W[i][0] + f.coef[2].estimate * W[i][2];
      s += (W[i][3] - pred) ** 2;
    }
    check("PRESS 公式 = 真正删一拟合", close(Math.sqrt(s / 20), loocv([0, 2]).cv, 1e-9));
  }
  const table2 = [
    [[0], "0.883", "0.877", "76.37", "6.96"],
    [[1], "0.064", "0.012", "118.03", "20.28"],
    [[2], "0.014", "-0.041", "119.09", "19.04"],
    [[0, 1], "0.883", "0.870", "78.37", "7.44"],
    [[0, 2], "0.920", "0.911", "70.83", "6.12"],
    [[1, 2], "0.075", "-0.034", "119.80", "20.58"],
    [[0, 1, 2], "0.920", "0.905", "72.82", "6.68"],
  ];
  for (const [vars, r2s, adj, aic, cv] of table2) {
    const m = loocv(vars);
    check(`表 2：${vars.join("+")}`, fx(m.f.r2, 3) === r2s && fx(m.f.adjR2, 3) === adj && fx(m.aic, 2) === aic && fx(m.cv, 2) === cv, `${fx(m.f.r2, 3)} ${fx(m.f.adjR2, 3)} ${fx(m.aic, 2)} ${fx(m.cv, 2)}`);
  }
  const d2 = R.diagnose(m2, [col(0), col(2)]);
  check("诊断：DW 2.06，BP P 0.31，QQ 0.973，r₁₈ −2.05", fx(d2.dw, 2) === "2.06" && fx(d2.bp.p, 2) === "0.31" && fx(d2.qqCorrelation, 3) === "0.973" && fx(d2.standardized[17], 2) === "-2.05");
  check("第 18 天：预测 159，残差 −10", fx(m2.fitted[17], 0) === "159" && fx(m2.residuals[17], 0) === "-10");
  const pr = R.predictOls(m2, [10, 5]);
  check("预测 156.56，CI [152.1, 161.0]，PI [144.2, 168.9]", fx(pr.yHat, 2) === "156.56" && fx(pr.ci[0], 1) === "152.1" && fx(pr.ci[1], 1) === "161.0" && fx(pr.pi[0], 1) === "144.2" && fx(pr.pi[1], 1) === "168.9");
  const t17 = D.tQuantile(0.975, 17);
  const q = (pr.ci[1] - pr.yHat) / (t17 * m2.sigma);
  check("PI 半宽 = t·σ̂·√(1 + q²)", close(pr.pi[1] - pr.yHat, t17 * m2.sigma * Math.sqrt(1 + q * q), 1e-9));
}

console.log("\n[6] 课程内容（KaTeX、练习题）");
{
  const lessons = L.phase17Lessons;
  check("共 5 课：86–90", lessons.map((l) => l.id).join() === "86,87,88,89,90");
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
  check("e86-1", ex["e86-1"] === 50 + 3 * 10);
  check("e86-2", close(ex["e86-2"], 535 / 42, 1e-3));
  check("e86-3", close(ex["e86-3"], 91.92857 + (535 / 42) * 10, 1e-2));
  check("e87-2", ex["e87-2"] === 4 + 9 + 1);
  check("e88-1", close(ex["e88-1"], 187.5315 + 4.554905 * 30 - 2.310981 * 45, 1e-2));
  check("e89-1", ex["e89-1"] === 145 - 140);
  check("e90-1", close(ex["e90-1"], 2.26 / 0.81, 1e-2));
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
process.exit(failures > 0 ? 1 : 0);
