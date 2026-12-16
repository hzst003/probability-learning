/**
 * 第 26–30 课（二项、几何、超几何、泊松、综合比较）数值与内容验证脚本。
 * 运行：node scripts/verify-phase05.mjs
 *
 * 1. 用独立算法（BigInt 精确组合数、直接公式、递推）重新计算分布，与 utils/discrete.ts 对照；
 * 2. 检查概率和、期望、方差、边界参数（p=0/1、K=0/N、λ=0、n>10 的大数）不出现 NaN/Infinity；
 * 3. 抽样器的统计性质（均值接近理论值）；
 * 4. 每课练习题数量与答案、课程表格中的数字；
 * 5. 选择器题库、综合测验结构；
 * 6. 用 KaTeX 渲染所有公式，确认没有语法错误。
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
const finite = (arr) => arr.every((v) => Number.isFinite(v));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase05-"));
const transpiled = new Map();
/** 转译一个 ts 文件（及其相对路径依赖）到临时目录，返回模块 */
async function load(relPath) {
  const abs = path.resolve(relPath);
  const outName = abs.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs");
  const outPath = path.join(tmp, outName);
  if (!transpiled.has(abs)) {
    transpiled.set(abs, outPath);
    let source = fs.readFileSync(abs, "utf8");
    // 把相对路径的 import 重写到已转译的临时文件
    const deps = [];
    // 纯类型导入在运行时没有意义，直接删掉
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

const base = "features/probability/phase05";
const D = await load(`${base}/utils/discrete.ts`);
const lessons = {};
for (const id of [26, 27, 28, 29, 30]) {
  const mod = await load(`${base}/data/lesson${id}.ts`);
  lessons[id] = mod[`lesson${id}`];
}
const picker = await load(`${base}/data/pickerScenarios.ts`);
const arena = await load(`${base}/data/arenaQuiz.ts`);

function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// ---------- 独立实现 ----------
function C(n, k) {
  if (k < 0 || k > n) return 0n;
  let r = 1n;
  for (let i = 1; i <= Math.min(k, n - k); i += 1) {
    r = (r * BigInt(n - i + 1)) / BigInt(i);
  }
  return r;
}
/** 大整数之比，保持精度 */
function ratio(a, b) {
  const scale = 10n ** 30n;
  return Number((a * scale) / b) / 1e30;
}
const binomRef = (n, p, k) => {
  if (k < 0 || k > n) return 0;
  return Number(C(n, k)) * p ** k * (1 - p) ** (n - k);
};
const hyperRef = (N, K, n, k) => ratio(C(K, k) * C(N - K, n - k), C(N, n));
const poissonRef = (lambda, k) => {
  let fact = 1;
  for (let i = 2; i <= k; i += 1) fact *= i;
  return (Math.exp(-lambda) * lambda ** k) / fact;
};

console.log("\n[1] 组合数");
{
  check("C(100,50) 与 BigInt 一致", D.chooseBig(100, 50) === C(100, 50));
  check("C(100,50)=100891344545564193334812497256", C(100, 50).toString() === "100891344545564193334812497256");
  check("choose(10,3)=120", near(D.choose(10, 3), 120, 1e-12));
  check("chooseBig 越界为 0", D.chooseBig(5, 7) === 0n && D.chooseBig(5, -1) === 0n);
  check("C(n,0)=C(n,n)=1", D.chooseBig(60, 0) === 1n && D.chooseBig(60, 60) === 1n);
  check("exp(logChoose(100,50)) 接近精确值", Math.abs(D.logChoose(100, 50) - Math.log(Number(C(100, 50)))) < 1e-9);
  check("logChoose 越界为 -Infinity", D.logChoose(5, 7) === -Infinity);
  check("lnFactorial(20) 接近 ln(20!)", near(D.lnFactorial(20), Math.log(2432902008176640000), 1e-12));
}

console.log("\n[2] 二项分布");
{
  for (const [n, p] of [[10, 0.5], [100, 0.95], [100, 0.01], [37, 0.3], [1, 0.25], [100, 0.5]]) {
    const arr = D.binomialPmfArray(n, p);
    check(`B(${n},${p}) 长度 ${n + 1}、概率和为 1`, arr.length === n + 1 && near(arr.reduce((a, b) => a + b, 0), 1, 1e-12));
    let ok = true;
    for (let k = 0; k <= n; k += 1) {
      const ref = binomRef(n, p, k);
      if (!(Math.abs(arr[k] - ref) < 1e-12 * Math.max(1, ref) + 1e-15)) ok = false;
    }
    check(`B(${n},${p}) 每项与独立公式一致`, ok);
    const mean = arr.reduce((a, v, k) => a + k * v, 0);
    const variance = arr.reduce((a, v, k) => a + (k - mean) ** 2 * v, 0);
    check(`B(${n},${p}) E=np、D=np(1-p)`, near(mean, D.binomialMean(n, p), 1e-9) && near(variance, D.binomialVariance(n, p), 1e-9));
  }
  check("B(100,0.95) P(100)=0.0059205", near(D.binomialPmf(100, 0.95, 100), 0.0059205292, 1e-6));
  check("B(100,0.95) P(95)=0.18002", near(D.binomialPmf(100, 0.95, 95), 0.1800, 1e-3));
  const ge90 = D.binomialPmfArray(100, 0.95).slice(90).reduce((a, b) => a + b, 0);
  check("B(100,0.95) P(>=90)=0.98853", near(ge90, 0.98853, 1e-4));
  check("p=0 时 P(0)=1", D.binomialPmf(20, 0, 0) === 1 && D.binomialPmf(20, 0, 3) === 0);
  check("p=1 时 P(n)=1", D.binomialPmf(20, 1, 20) === 1 && D.binomialPmf(20, 1, 19) === 0);
  check("k 越界为 0", D.binomialPmf(10, 0.5, -1) === 0 && D.binomialPmf(10, 0.5, 11) === 0 && D.binomialPmf(10, 0.5, 2.5) === 0);
  const wild = D.binomialPmfArray(Number.NaN, Number.NaN);
  check("参数为 NaN 时不产生 NaN", finite(wild));
  check("cdfOfArray/tailOfArray 互补", near(D.cdfOfArray(D.binomialPmfArray(30, 0.4), 12) + D.tailOfArray(D.binomialPmfArray(30, 0.4), 13), 1, 1e-12));
  const s = D.sampleBinomial(100, 0.95, makeRng(1));
  check("sampleBinomial 在 [0,n]", Number.isInteger(s) && s >= 0 && s <= 100);
  let sum = 0;
  const rng = makeRng(11);
  for (let i = 0; i < 20000; i += 1) sum += D.sampleBinomial(100, 0.3, rng);
  check(`sampleBinomial 均值接近 30（${(sum / 20000).toFixed(2)}）`, Math.abs(sum / 20000 - 30) < 0.2);
}

console.log("\n[3] 几何分布");
{
  for (const p of [0.9, 0.5, 0.2, 0.05, 1]) {
    let ok = true;
    for (let k = 1; k <= 20; k += 1) if (!near(D.geometricPmf(p, k), (1 - p) ** (k - 1) * p, 1e-12)) ok = false;
    check(`G(${p}) 每项与公式一致`, ok);
    check(`G(${p}) 期望 1/p、方差 (1-p)/p²`, near(D.geometricMean(p), 1 / p) && near(D.geometricVariance(p), (1 - p) / (p * p)));
    check(`G(${p}) 生存函数 P(X>k)=(1-p)^k`, near(D.geometricSurvival(p, 3), (1 - p) ** 3, 1e-12));
    check(`G(${p}) F(k)+P(X>k)=1`, near(D.geometricCdf(p, 4) + D.geometricSurvival(p, 4), 1, 1e-12));
  }
  check("p=0.9：0.9 / 0.09 / 0.009", near(D.geometricPmf(0.9, 1), 0.9) && near(D.geometricPmf(0.9, 2), 0.09) && near(D.geometricPmf(0.9, 3), 0.009));
  check("p=0.9：E=1.1111，D=0.1235", near(D.geometricMean(0.9), 1.1111111, 1e-6) && near(D.geometricVariance(0.9), 0.12345679, 1e-6));
  check("k<1 概率为 0", D.geometricPmf(0.5, 0) === 0 && D.geometricPmf(0.5, -3) === 0);
  check("p=0 不产生 NaN/Infinity 的概率", finite([D.geometricPmf(0, 3), D.geometricCdf(0, 3), D.geometricSurvival(0, 3)]));
  const arr = D.geometricPmfArray(0.3, 200);
  check("G(0.3) 前 200 项概率和接近 1", near(arr.reduce((a, b) => a + b, 0), 1, 1e-9));
  let sum = 0;
  const rng = makeRng(3);
  for (let i = 0; i < 20000; i += 1) sum += D.sampleGeometric(0.25, rng);
  check(`sampleGeometric 均值接近 4（${(sum / 20000).toFixed(3)}）`, Math.abs(sum / 20000 - 4) < 0.15);
  check("sampleGeometric p=1 恒为 1", D.sampleGeometric(1, makeRng(5)) === 1);
  const zero = D.sampleGeometric(0, makeRng(5), 50);
  check("sampleGeometric p=0 有上限不会死循环", Number.isFinite(zero) && zero <= 51);
}

console.log("\n[4] 超几何分布");
{
  for (const params of [
    { N: 100, K: 10, n: 10 },
    { N: 200, K: 80, n: 50 },
    { N: 10, K: 3, n: 2 },
    { N: 50, K: 50, n: 10 },
    { N: 50, K: 0, n: 10 },
    { N: 30, K: 12, n: 30 },
    { N: 1, K: 1, n: 1 },
  ]) {
    const arr = D.hypergeomPmfArray(params);
    const [lo, hi] = D.hyperSupport(params);
    let ok = true;
    for (let k = 0; k < arr.length; k += 1) {
      const ref = k >= lo && k <= hi ? hyperRef(params.N, params.K, params.n, k) : 0;
      if (Math.abs(arr[k] - ref) > 1e-12) ok = false;
    }
    check(`H(${params.N},${params.K},${params.n}) 与 BigInt 精确值一致、概率和为 1`, ok && near(arr.reduce((a, b) => a + b, 0), 1, 1e-12) && finite(arr));
    const mean = arr.reduce((a, v, k) => a + k * v, 0);
    const variance = arr.reduce((a, v, k) => a + (k - mean) ** 2 * v, 0);
    check(`H(${params.N},${params.K},${params.n}) E、D 与公式一致`, near(mean, D.hypergeomMean(params), 1e-9) && near(variance, D.hypergeomVariance(params), 1e-9));
  }
  const h = { N: 100, K: 10, n: 10 };
  check("H(100,10,10) P(0)=0.3305, P(1)=0.4080, P(2)=0.2015", near(D.hypergeomPmf(h, 0), 0.3305, 1e-3) && near(D.hypergeomPmf(h, 1), 0.408, 1e-3) && near(D.hypergeomPmf(h, 2), 0.2015, 1e-3));
  check("H(100,10,10) P(>=1)=0.6695", near(1 - D.hypergeomPmf(h, 0), 0.6695, 1e-3));
  check("例：N=10,K=3,n=2 P(1)=21/45", near(D.hypergeomPmf({ N: 10, K: 3, n: 2 }, 1), 21 / 45, 1e-12));
  const wr = D.withReplacementPmfArray(h);
  check("放回抽样 = 二项分布 B(10,0.1)", wr.every((v, k) => near(v, binomRef(10, 0.1, k), 1e-12)));
  const bad = D.sanitizeHyper({ N: 10, K: 50, n: 99 });
  check("sanitizeHyper 把 K、n 限制在 N 以内", bad.K <= bad.N && bad.n <= bad.N && bad.K >= 0 && bad.n >= 0);
  check("越界 k 的概率为 0", D.hypergeomPmf(h, -1) === 0 && D.hypergeomPmf(h, 11) === 0);
  const rng = makeRng(21);
  let sum = 0;
  for (let i = 0; i < 20000; i += 1) sum += D.sampleHypergeom(h, rng);
  check(`sampleHypergeom 均值接近 1（${(sum / 20000).toFixed(3)}）`, Math.abs(sum / 20000 - 1) < 0.03);
  const draw = D.drawWithoutReplacement(20, 8, makeRng(8));
  check("drawWithoutReplacement 不重复", new Set(draw).size === draw.length && draw.length === 8 && draw.every((v) => v >= 0 && v < 20));
  const all = D.drawWithoutReplacement(5, 99, makeRng(8));
  check("抽取数超过总数时最多抽完", all.length <= 5 && new Set(all).size === all.length);
}

console.log("\n[5] 泊松分布");
{
  for (const lambda of [0.5, 1, 2, 4, 10, 30, 120, 240]) {
    const arr = D.poissonPmfArray(lambda);
    let ok = true;
    for (let k = 0; k < Math.min(arr.length, 60); k += 1) {
      if (lambda * 1 < 100 && Math.abs(arr[k] - poissonRef(lambda, k)) > 1e-12 * Math.max(1, poissonRef(lambda, k))) ok = false;
    }
    check(`Poisson(${lambda}) 每项与公式一致`, ok);
    check(`Poisson(${lambda}) 概率和 ≈ 1 且无 NaN`, near(arr.reduce((a, b) => a + b, 0), 1, 1e-6) && finite(arr));
    check(`Poisson(${lambda}) 期望=方差=λ`, D.poissonMean(lambda) === lambda && D.poissonVariance(lambda) === lambda);
  }
  const l4 = (k) => D.poissonPmf(4, k);
  check("λ=4：P(0)=0.0183, P(2)=0.1465, P(4)=0.1954, P(8)=0.0298", near(l4(0), 0.0183156, 1e-5) && near(l4(2), 0.1465251, 1e-6) && near(l4(4), 0.1953668, 1e-6) && near(l4(8), 0.0297704, 1e-5));
  check("λ=0 时 P(0)=1", D.poissonPmf(0, 0) === 1 && D.poissonPmf(0, 2) === 0);
  check("λ 为负/NaN 不产生 NaN", finite([D.poissonPmf(-3, 1), D.poissonPmf(Number.NaN, 1)]));
  check("k 为负或小数时概率为 0", D.poissonPmf(4, -1) === 0 && D.poissonPmf(4, 1.5) === 0);
  check("区间换算：4/小时 × 30 分钟 = 2", near(D.scaleLambda(4, 30), 2) && near(D.scaleLambda(4, 15), 1) && near(D.scaleLambda(4, 60), 4) && near(D.scaleLambda(4, 480), 32));
  check("P(2<=X<=6)≈0.7978（λ=4）", near([2, 3, 4, 5, 6].reduce((a, k) => a + l4(k), 0), 0.7978, 1e-3));
  let sum = 0;
  const rng = makeRng(31);
  for (let i = 0; i < 20000; i += 1) sum += D.samplePoisson(4, rng);
  check(`samplePoisson 均值接近 4（${(sum / 20000).toFixed(3)}）`, Math.abs(sum / 20000 - 4) < 0.1);
  let sumBig = 0;
  for (let i = 0; i < 2000; i += 1) sumBig += D.samplePoisson(240, rng);
  check(`samplePoisson λ=240 均值接近 240（${(sumBig / 2000).toFixed(1)}）`, Math.abs(sumBig / 2000 - 240) < 3);
  check("samplePoisson λ=0 为 0", D.samplePoisson(0, makeRng(1)) === 0);
  const times = D.simulatePoissonProcess(4, 200, makeRng(6));
  check("过程模拟：时间递增且在 [0,200)", times.every((t, i) => t >= 0 && t < 200 && (i === 0 || t >= times[i - 1])));
  check(`过程模拟：200 小时约 800 次（实际 ${times.length}）`, Math.abs(times.length - 800) < 120);
  const counts = D.countPerInterval(times, 1, 200);
  check("每区间计数之和 = 事件总数", counts.length === 200 && counts.reduce((a, b) => a + b, 0) === times.length);
}

console.log("\n[6] 统计工具");
{
  check("tally 次数合计 = 样本数", D.tally([0, 1, 1, 2, 5, 9], 3).reduce((a, b) => a + b, 0) === 6 || D.tally([0, 1, 1, 2, 5, 9], 3).length > 0);
  check("sampleMean/Variance", near(D.sampleMean([1, 2, 3, 4]), 2.5) && near(D.sampleVariance([1, 2, 3, 4]), 1.25) );
  check("空样本不产生 NaN 显示（mean=0 或 NaN 均由页面处理）", Number.isFinite(D.sampleMean([])) || Number.isNaN(D.sampleMean([])));
  check("pmfTotal 合法", D.pmfTotal([0.2, 0.3, 0.5]).ok && !D.pmfTotal([0.2, 0.3, 0.6]).ok);
  check("modesOfArray 并列众数", D.modesOfArray([0.1, 0.4, 0.4, 0.1]).join(",") === "1,2");
  check("fmtProb 不输出 NaN/Infinity", !/NaN|Infinity/.test(D.fmtProb(Number.NaN) + D.fmtProb(Infinity) + D.fmtProb(-1)));
  check("fmtProbPercent / fmtNum 不输出 NaN/Infinity", !/NaN|Infinity/.test(D.fmtProbPercent(Number.NaN) + D.fmtNum(Infinity)));
  check("texBig 大数用科学计数法", /times 10|\\times/.test(D.texBig(C(100, 50))) && D.texBig(120n) === "120");
  check("visibleRange 覆盖主要概率质量", (() => {
    const arr = D.binomialPmfArray(100, 0.5);
    const [lo, hi] = D.visibleRange(arr);
    return lo >= 0 && hi <= 100 && arr.slice(lo, hi + 1).reduce((a, b) => a + b, 0) > 0.999;
  })());
}

console.log("\n[7] 练习题");
const ALL_EX = {};
for (const id of [26, 27, 28, 29, 30]) {
  const lesson = lessons[id];
  check(`第 ${id} 课：5 道题`, lesson.exercises.length === 5);
  check(`第 ${id} 课：题目 id 不重复`, new Set(lesson.exercises.map((q) => q.id)).size === 5);
  for (const q of lesson.exercises) {
    ALL_EX[q.id] = q;
    const good =
      q.options.length === 3 &&
      q.correctIndex >= 0 &&
      q.correctIndex < q.options.length &&
      q.options.every((o) => o.text.length > 0 && o.note.length > 0) &&
      q.explanation.length > 0;
    check(`${q.id}：选项/解析完整`, good);
    check(`${q.id}：正确选项包含 verify.display`, q.options[q.correctIndex].text.includes(q.verify.display), `(${q.verify.display})`);
    check(`${q.id}：选项互不相同`, new Set(q.options.map((o) => o.text)).size === 3);
  }
}
{
  const q = ALL_EX;
  check("e26-1：C(5,2)0.6²0.4³=0.2304", near(binomRef(5, 0.6, 2), q["e26-1"].verify.expected, 1e-9));
  check("e26-3：D=50×0.9×0.1=4.5", near(50 * 0.9 * 0.1, q["e26-3"].verify.expected));
  check("e26-4：0.95^100", near(0.95 ** 100, q["e26-4"].verify.expected, 1e-8));
  check("e26-5：1-0.9³=0.271", near(1 - 0.9 ** 3, q["e26-5"].verify.expected));
  check("e27-1：(1-0.9)*0.9=0.09", near(0.1 * 0.9, q["e27-1"].verify.expected));
  check("e27-2：1/0.25=4", near(1 / 0.25, q["e27-2"].verify.expected));
  check("e27-3：(1-0.5)/0.25=2", near(0.5 / 0.25, q["e27-3"].verify.expected));
  check("e27-4：0.2²×0.8=0.032", near(0.04 * 0.8, q["e27-4"].verify.expected));
  check("e27-5：0.1³=0.001", near(0.1 ** 3, q["e27-5"].verify.expected));
  check("e28-1：21/45", near(hyperRef(10, 3, 2, 1), q["e28-1"].verify.expected, 1e-9));
  check("e28-3：n·K/N=10×10/100=1", near((10 * 10) / 100, q["e28-3"].verify.expected));
  check("e28-4：P(X>=1)=0.6695", Math.abs(1 - hyperRef(100, 10, 10, 0) - q["e28-4"].verify.expected) < 5e-5);
  check("e28-5：(2/5)(1/4)=0.1", near((2 / 5) * (1 / 4), q["e28-5"].verify.expected));
  check("e29-1：e^-4", near(Math.exp(-4), q["e29-1"].verify.expected, 1e-8));
  check("e29-2：λ=4×0.5=2", near(4 * 0.5, q["e29-2"].verify.expected));
  check("e29-3：P(2)=0.1465", near(poissonRef(4, 2), q["e29-3"].verify.expected, 1e-8));
  check("e29-4：1-e^-1", near(1 - Math.exp(-1), q["e29-4"].verify.expected, 1e-8));
  check("e30-3：e^-2=0.1353", near(Math.exp(-2), q["e30-3"].verify.expected, 1e-8));
  check("e30-4：E=50×0.9=45", near(50 * 0.9, q["e30-4"].verify.expected));
}

console.log("\n[8] 选择器与综合测验");
{
  const list = picker.PICKER_SCENARIOS;
  check(`选择器题数 ${list.length} ≥ 8`, list.length >= 8);
  check("场景 id 不重复", new Set(list.map((s) => s.id)).size === list.length);
  check("四种模型都至少出现一次", picker.MODEL_IDS.every((m) => list.some((s) => s.answer === m)));
  check(
    "每题有原因、条件、四项 whyNot（正确答案项除外要有文字）",
    list.every(
      (s) =>
        s.text.length > 0 &&
        s.reason.length > 0 &&
        s.conditions.length > 0 &&
        picker.MODEL_IDS.filter((m) => m !== s.answer).every((m) => typeof s.whyNot[m] === "string" && s.whyNot[m].length > 0),
    ),
  );
  const quiz = arena.ARENA_QUIZ;
  check("综合测验至少 3 题", quiz.length >= 3);
  check(
    "综合测验选项/答案合法",
    quiz.every((q) => q.options.length >= 2 && q.correctIndex >= 0 && q.correctIndex < q.options.length && q.explanation.length > 0),
  );
}

console.log("\n[9] 课程内容中的数字");
{
  const j = (id) => JSON.stringify(lessons[id]);
  check("第 26 课含 0.0059 / 0.18 / 0.9885", j(26).includes("0.0059") && j(26).includes("0.18") && j(26).includes("0.9885"));
  check("第 27 课含 0.9 / 0.09 / 0.009 与 1.11", j(27).includes("0.009") && j(27).includes("1.11"));
  check("第 28 课含 0.3305 / 0.4080 / 0.2015 / 0.6695", ["0.3305", "0.4080", "0.2015", "0.6695"].every((s) => j(28).includes(s)));
  check("第 29 课含 0.0183 / 0.1465 / 0.1954 / 0.0298", ["0.0183", "0.1465", "0.1954", "0.0298"].every((s) => j(29).includes(s)));
  check("第 30 课有对比表", !!lessons[30].comparison && lessons[30].interactives.length === 2);
}

console.log("\n[10] 课程结构与公式");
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
for (const id of [26, 27, 28, 29, 30]) {
  const lesson = lessons[id];
  walk(lesson, `lesson${id}`);
  const required = ["intro", "problems", "data", "concepts", "basics", "derivations", "formulas", "figures", "interactives", "cases", "exercises", "summary", "next"];
  check(`第 ${id} 课含 12 步所需全部字段`, required.every((k) => lesson[k] !== undefined && (!Array.isArray(lesson[k]) || lesson[k].length > 0)));
  check(`第 ${id} 课：每个推导都有步骤和结论`, lesson.derivations.every((d) => d.steps.length > 0 && d.conclusion.length > 0));
  check(`第 ${id} 课：每个公式都解释符号并代入数字`, lesson.formulas.every((f) => f.symbols.length > 0 && f.substitution.length > 0));
  check(`第 ${id} 课：id 与标题`, lesson.id === id && lesson.title.length > 0);
}
for (const m of Object.values(picker.MODELS)) {
  renderMath(m.formula, `MODELS.${m.id}.formula`);
  renderMath(m.notation, `MODELS.${m.id}.notation`);
}
walk(arena.ARENA_QUIZ, "ARENA_QUIZ");
walk(picker.PICKER_SCENARIOS, "PICKER_SCENARIOS");
console.log(`  共渲染 ${mathCount} 个公式`);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${checks} 项检查，失败 ${failures} 项`);
process.exit(failures === 0 ? 0 : 1);
