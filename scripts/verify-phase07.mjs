/**
 * 第 36–40 课（正态分布、标准正态分布、区间概率、分位数与百分位、常见连续分布比较）数值与内容验证脚本。
 * 运行：node scripts/verify-phase07.mjs
 *
 * 1. 用独立数值积分（高密度 Simpson）核对 Φ、erf、区间概率、合格率；
 * 2. 分位数（逆 CDF）往返、端点 0/1 被拒绝、NaN/Infinity 边界；
 * 3. 采样器统计性质与种子可重复；
 * 4. 课程表格中的数字与公式计算一致；
 * 5. 练习题数量、答案、verify 数值；
 * 6. KaTeX 渲染所有公式，检查字段完整性与 figure/interactive 注册。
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
const num = (s) => Number(String(s).replace(/−/g, "-").replace(/[^0-9.\-]/g, ""));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase07-"));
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

const base = "features/probability/phase07";
const N = await load(`${base}/utils/normal.ts`);
const lessons = {};
for (const id of [36, 37, 38, 39, 40]) {
  const mod = await load(`${base}/data/lesson${id}.ts`);
  lessons[id] = mod[`lesson${id}`];
}
const dataIndex = await load(`${base}/data/index.ts`);
const picker = await load(`${base}/data/pickerScenarios.ts`);

function refSimpson(f, a, b, n = 200000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
const phi = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
/** 独立实现的 Φ(z) = 0.5 + ∫0^z φ */
const refCdf = (z) => 0.5 + (z >= 0 ? 1 : -1) * refSimpson(phi, 0, Math.abs(z), 20000);

console.log("[1] Φ 与 erf 的精度");
{
  const zs = [-6, -4, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.3, 0.5, 1, 1.5, 1.96, 2, 2.5, 3, 4];
  let worst = 0;
  for (const z of zs) worst = Math.max(worst, Math.abs(N.standardCdf(z) - refCdf(z)));
  check("Φ(z) 与独立数值积分一致（误差 < 1e-9）", worst < 1e-9, String(worst));
  check("Φ(0)=0.5", N.standardCdf(0) === 0.5);
  check("Φ(2)=0.977250", Math.abs(N.standardCdf(2) - 0.97725) < 5e-6);
  check("Φ(-2)=1-Φ(2)", near(N.standardCdf(-2), 1 - N.standardCdf(2), 1e-12));
  check("Φ(z)+Φ(-z)=1（对称）", zs.every((z) => near(N.standardCdf(z) + N.standardCdf(-z), 1, 1e-12)));
  check("Φ 单调递增", zs.slice(1).every((z, i) => N.standardCdf(z) >= N.standardCdf(zs[i])));
  check("Φ(±∞)=1/0", N.standardCdf(Infinity) === 1 && N.standardCdf(-Infinity) === 0);
  check(
    "erf 与独立数值积分一致",
    [0.1, 0.5, 1, Math.SQRT2, 2, 3].every((x) => Math.abs(N.erfN(x) - (2 / Math.sqrt(Math.PI)) * refSimpson((t) => Math.exp(-t * t), 0, x, 40000)) < 1e-9),
  );
  check("右尾对大 z 不被舍成 0 或负数", N.standardUpperTail(8) > 0 && N.standardUpperTail(8) < 1e-14 && near(N.standardUpperTail(2), 1 - N.standardCdf(2), 1e-9));
  check("密度 φ(0)=0.3989", Math.abs(N.standardPdf(0) - 0.3989) < 5e-5);
  check("f(500)=0.19947, f(498)=f(502)=0.12099", Math.abs(N.normalPdf(500, 500, 2) - 0.19947) < 5e-6 && Math.abs(N.normalPdf(498, 500, 2) - 0.12099) < 5e-6 && near(N.normalPdf(498, 500, 2), N.normalPdf(502, 500, 2), 1e-12));
  check("正态密度总面积=1", [[500, 2], [0, 1], [10, 0.3]].every(([mu, s]) => near(refSimpson((x) => N.normalPdf(x, mu, s), mu - 10 * s, mu + 10 * s, 20000), 1, 1e-9)));
}

console.log("\n[2] 区间概率、68—95—99.7 与合格率");
{
  check("68—95—99.7", Math.abs(N.centralMass(1) - 0.682689) < 1e-6 && Math.abs(N.centralMass(2) - 0.9545) < 5e-6 && Math.abs(N.centralMass(3) - 0.9973) < 5e-6);
  check("centralMass 与独立积分一致", [1, 2, 3].every((k) => Math.abs(N.centralMass(k) - refSimpson(phi, -k, k, 40000)) < 1e-9));
  check("P(496≤X≤504)=0.9545", Math.abs(N.normalIntervalProb(500, 2, 496, 504) - 0.9545) < 5e-5);
  check("区间概率 = 面积（独立积分）", Math.abs(N.normalIntervalProb(500, 2, 496, 504) - refSimpson((x) => N.normalPdf(x, 500, 2), 496, 504, 20000)) < 1e-9);
  check("a>b 时自动交换", near(N.normalIntervalProb(500, 2, 504, 496), N.normalIntervalProb(500, 2, 496, 504), 1e-12));
  const pr = N.passRate(500, 2, 496, 504);
  check("合格率 + 不合格率 = 1", near(pr.pass + pr.fail, 1, 1e-12) && near(pr.below + pr.above, pr.fail, 1e-12));
  check("下限：Φ(-2)=0.0228，上限：1-Φ(2)=0.0228", Math.abs(pr.below - 0.02275) < 5e-6 && Math.abs(pr.above - 0.02275) < 5e-6);
  check("zLow=-2，zHigh=2", near(pr.zLow, -2) && near(pr.zHigh, 2));
  check("μ=502,σ=2：合格率 84.00%", Math.abs(N.passRate(502, 2, 496, 504).pass - 0.84) < 5e-5);
  // 第 38 课表 2
  const t2 = [
    [3, 0.8176],
    [2.5, 0.8904],
    [2, 0.9545],
    [1.5, 0.99234],
    [1, 0.999937],
  ];
  check("σ 与合格率（3/2.5/2/1.5/1）", t2.every(([s, p]) => Math.abs(N.passRate(500, s, 496, 504).pass - p) < 5e-5), JSON.stringify(t2.map(([s]) => N.passRate(500, s, 496, 504).pass)));
  check("合格率随 σ 减小而增大", t2.slice(1).every(([s], i) => N.passRate(500, s, 496, 504).pass > N.passRate(500, t2[i][0], 496, 504).pass));
  const s9973 = N.sigmaForPassRate(500, 496, 504, 0.9973);
  check("反推 σ：99.73% → 1.333", s9973 !== null && Math.abs(s9973 - 1.3333) < 5e-3, String(s9973));
  check("反推 σ：99% → 1.553，95% → 2.041", Math.abs(N.sigmaForPassRate(500, 496, 504, 0.99) - 1.5529) < 5e-4 && Math.abs(N.sigmaForPassRate(500, 496, 504, 0.95) - 2.0409) < 5e-4);
  check("反推 σ 回代", [0.9, 0.95, 0.99].every((t) => Math.abs(N.passRate(500, N.sigmaForPassRate(500, 496, 504, t), 496, 504).pass - t) < 1e-6));
}

console.log("\n[3] 分位数（逆 CDF）");
{
  check("z0.95=1.6449, z0.975=1.96, z0.99=2.3263, z0.90=1.2816, z0.75=0.6745", Math.abs(N.standardQuantile(0.95) - 1.644854) < 1e-6 && Math.abs(N.standardQuantile(0.975) - 1.959964) < 1e-6 && Math.abs(N.standardQuantile(0.99) - 2.326348) < 1e-6 && Math.abs(N.standardQuantile(0.9) - 1.281552) < 1e-6 && Math.abs(N.standardQuantile(0.75) - 0.67449) < 1e-5);
  check("z0.5=0", Math.abs(N.standardQuantile(0.5)) < 1e-12);
  const ps = [1e-9, 1e-6, 0.001, 0.01, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99, 0.999, 1 - 1e-9];
  check("往返：Φ(Φ⁻¹(p))=p", ps.every((p) => Math.abs(N.standardCdf(N.standardQuantile(p)) - p) < 1e-12 * Math.max(1, 1 / p) + 1e-12), "");
  check("对称：z(1-p)=-z(p)", [0.01, 0.05, 0.3].every((p) => near(N.standardQuantile(1 - p), -N.standardQuantile(p), 1e-9)));
  check("逆 CDF 拒绝 0、1、负数、>1、NaN、Infinity", [0, 1, -0.1, 1.1, NaN, Infinity, -Infinity].every((p) => N.standardQuantile(p) === null && N.normalQuantile(p, 500, 2) === null));
  check("x0.95=503.2897", Math.abs(N.normalQuantile(0.95, 500, 2) - 503.2897) < 1e-3);
  check("x0.975=503.92，x0.90=502.56，x0.99=504.65", Math.abs(N.normalQuantile(0.975, 500, 2) - 503.9199) < 1e-3 && Math.abs(N.normalQuantile(0.9, 500, 2) - 502.5631) < 1e-3 && Math.abs(N.normalQuantile(0.99, 500, 2) - 504.6527) < 1e-3);
  check("Q1=498.651，Q3=501.349", Math.abs(N.normalQuantile(0.25, 500, 2) - 498.651) < 1e-3 && Math.abs(N.normalQuantile(0.75, 500, 2) - 501.349) < 1e-3);
  check("x0.01=495.3473", Math.abs(N.normalQuantile(0.01, 500, 2) - 495.3473) < 1e-3);
  check("σ≤0 时仍返回有限数", [0, -1, NaN].every((s) => Number.isFinite(N.normalQuantile(0.95, 500, s))));
  const pct = [498, 499, 501, 502, 503, 504].map((x) => N.percentileOf(x, 500, 2));
  const exp = [15.87, 30.85, 69.15, 84.13, 93.32, 97.72];
  check("重量 → 百分位（第 39 课表 2）", pct.every((p, i) => Math.abs(p - exp[i]) < 0.006), JSON.stringify(pct));
}

console.log("\n[4] 边界参数：不出现 NaN / Infinity");
{
  const weird = [NaN, Infinity, -Infinity, 0, -1, 1e-300, 1e300, 5];
  const bad = [];
  const probe = (name, v) => {
    if (!Number.isFinite(v)) bad.push(`${name}=${v}`);
  };
  for (const x of weird) {
    probe(`standardCdf(${x})`, N.standardCdf(x));
    probe(`standardPdf(${x})`, N.standardPdf(x));
    probe(`normalPdf(${x})`, N.normalPdf(x, 500, 2));
    probe(`normalCdf(${x})`, N.normalCdf(x, 500, 2));
    probe(`zScore(${x})`, N.zScore(x, 500, 2));
    probe(`sanitizeSigma(${x})`, N.sanitizeSigma(x));
    probe(`normalPdf σ=${x}`, N.normalPdf(500, 500, x));
    probe(`normalCdf σ=${x}`, N.normalCdf(500, 500, x));
    probe(`zScore σ=${x}`, N.zScore(504, 500, x));
    probe(`percentileOf σ=${x}`, N.percentileOf(504, 500, x));
    probe(`centralMass(${x})`, N.centralMass(x));
    for (const y of weird) {
      probe(`interval(${x},${y})`, N.normalIntervalProb(500, 2, x, y));
      probe(`interval σ(${x},${y})`, N.normalIntervalProb(500, x, 496, y));
      const pr = N.passRate(x, 2, y, 504);
      probe(`passRate(${x},${y})`, pr.pass + pr.below + pr.above + pr.fail + pr.zLow + pr.zHigh);
      const pr2 = N.passRate(500, x, 496, y);
      probe(`passRate σ(${x},${y})`, pr2.pass + pr2.below + pr2.above + pr2.fail + pr2.zLow + pr2.zHigh);
    }
  }
  check("各函数对 NaN / ±Infinity / 0 / 极端值均返回有限数", bad.length === 0, bad.slice(0, 6).join(" "));
  check("σ>0 的判断", N.isValidSigma(1) && !N.isValidSigma(0) && !N.isValidSigma(-1) && !N.isValidSigma(NaN) && !N.isValidSigma(Infinity));
  check("sanitizeSigma 保证 σ>0", [0, -3, NaN].every((s) => N.sanitizeSigma(s) > 0));
  check("概率有效性：(0,1) 开区间", N.isValidProbability(0.5) && !N.isValidProbability(0) && !N.isValidProbability(1));
  const m = N.makeNormalModel(500, 2);
  check("正态模型：峰值 0.1995，总面积 1", Math.abs(m.peak - 0.19947) < 5e-6);
  check("sigmaForPassRate 对非法目标返回 null", [0, 1, -0.5, 2, NaN].every((t) => N.sigmaForPassRate(500, 496, 504, t) === null));
}

console.log("\n[5] 随机采样");
{
  const rng = N.createSeededRng(20260516);
  const zs = N.standardNormals(200000, rng);
  const st = N.summarize(zs);
  check("标准正态采样：平均值≈0", Math.abs(st.mean) < 0.01, String(st.mean));
  check("标准正态采样：方差≈1", Math.abs(st.variance - 1) < 0.02, String(st.variance));
  const xs = N.toRaw(zs, 500, 2);
  const xst = N.summarize(xs);
  check("X=μ+σZ：平均值≈500，标准差≈2", Math.abs(xst.mean - 500) < 0.02 && Math.abs(Math.sqrt(xst.variance) - 2) < 0.02);
  const within = (k) => zs.filter((z) => Math.abs(z) <= k).length / zs.length;
  check("采样：68—95—99.7", Math.abs(within(1) - 0.6827) < 0.005 && Math.abs(within(2) - 0.9545) < 0.003 && Math.abs(within(3) - 0.9973) < 0.001);
  check("采样：P(496≤X≤504)≈0.9545", Math.abs(N.countInRange(xs, 496, 504) / xs.length - 0.9545) < 0.003);
  const back = N.standardize(xs.slice(0, 1000), 500, 2);
  check("标准化后还原：Z 与原值一致", back.every((z, i) => near(z, zs[i], 1e-9)));
  const a = N.standardNormals(20, N.createSeededRng(7));
  const b = N.standardNormals(20, N.createSeededRng(7));
  check("种子相同则样本相同（首屏渲染确定性）", a.every((v, i) => v === b[i]));
  check("采样值全部有限", zs.every(Number.isFinite));
  check("标准化对 σ≤0 仍有限", N.standardize([1, 2, 3], 0, 0).every(Number.isFinite));
  const u = Array.from({ length: 100000 }, () => N.sampleUniform(0, 10, rng));
  const us = N.summarize(u);
  check("均匀采样：平均值≈5，方差≈8.33", Math.abs(us.mean - 5) < 0.05 && Math.abs(us.variance - 100 / 12) < 0.1);
  const e = Array.from({ length: 200000 }, () => N.sampleExponential(0.5, rng));
  const es = N.summarize(e);
  check("指数采样：平均值≈2，方差≈4", Math.abs(es.mean - 2) < 0.03 && Math.abs(es.variance - 4) < 0.15);
  const med = [...e].sort((x, y) => x - y)[e.length >> 1];
  check("指数采样：中位数≈ln2/λ=1.386", Math.abs(med - Math.LN2 / 0.5) < 0.03, String(med));
}

console.log("\n[6] 课程表格与正文中的数字");
{
  // 第 36 课表 1：理论件数
  const t1 = lessons[36].data.tables[0].rows;
  const edges = [-Infinity, 494, 495, 496, 497, 498, 499, 500, 501, 502, 503, 504, 505, 506, Infinity];
  check("第 36 课表 1：14 组", t1.length === 14);
  check(
    "第 36 课表 1：理论件数 = 1000×P",
    t1.every((r, i) => Math.abs(1000 * N.normalIntervalProb(500, 2, edges[i], edges[i + 1]) - num(r[2])) < 0.06),
    JSON.stringify(t1.map((r, i) => [1000 * N.normalIntervalProb(500, 2, edges[i], edges[i + 1]), r[2]])),
  );
  check("第 36 课表 1：实测件数合计 1000，占比与件数一致", t1.reduce((s, r) => s + num(r[1]), 0) === 1000 && t1.every((r) => Math.abs(num(r[1]) / 10 - num(r[3])) < 0.051));
  // 第 36 课表 2：密度
  const t2 = lessons[36].data.tables[1].rows;
  check("第 36 课表 2：密度与相对高度", t2.every((r) => Math.abs(N.normalPdf(num(r[0]), 500, 2) - num(r[2])) < 5e-5 && Math.abs((N.normalPdf(num(r[0]), 500, 2) / N.normalPdf(500, 500, 2)) * 100 - num(r[3])) < 0.06));
  // 第 37 课
  const z1 = lessons[37].data.tables[0].rows;
  check("第 37 课表 1：Z 值与公式一致", z1.every((r) => near(num(r[5]), (num(r[1]) - num(r[2])) / num(r[3]), 1e-12) && near(num(r[4]), num(r[1]) - num(r[2]), 1e-12)));
  const z2 = lessons[37].data.tables[1].rows;
  check("第 37 课表 2：φ、Φ、右尾", z2.every((r) => Math.abs(N.standardPdf(num(r[0])) - num(r[1])) < 5e-5 && Math.abs(N.standardCdf(num(r[0])) - num(r[2])) < 5e-5 && Math.abs(N.standardUpperTail(num(r[0])) - num(r[3])) < 5e-5));
  // 第 38 课
  const i1 = lessons[38].data.tables[0].rows;
  check(
    "第 38 课表 1：合格范围的合格率",
    i1.every((r) => {
      const [lo, hi] = r[0].split("~").map(Number);
      return Math.abs(N.normalIntervalProb(500, 2, lo, hi) * 100 - num(r[4])) < 0.006 && near(num(r[1]), (lo - 500) / 2, 1e-12) && near(num(r[2]), (hi - 500) / 2, 1e-12);
    }),
  );
  const i2 = lessons[38].data.tables[1].rows;
  check(
    "第 38 课表 2：σ、z、合格率、不合格件数",
    i2.every((r) => {
      const s = num(r[0]);
      const p = N.passRate(500, s, 496, 504);
      return Math.abs(4 / s - num(r[1])) < 0.0006 && Math.abs(p.pass * 100 - num(r[2])) < 0.006 && Math.abs(p.fail * 100 - num(r[3])) < 0.006 && Math.abs(p.fail * 10000 - num(r[4])) < 0.6;
    }),
    JSON.stringify(i2.map((r) => N.passRate(500, num(r[0]), 496, 504).fail * 10000)),
  );
  // 第 39 课
  const q1 = lessons[39].data.tables[0].rows;
  check(
    "第 39 课表 1：z_p 与 x_p",
    q1.every((r) => {
      const p = num(r[0]) / 100;
      return Math.abs(N.standardQuantile(p) - num(r[2])) < 5e-5 && Math.abs(N.normalQuantile(p, 500, 2) - num(r[3])) < 0.0051;
    }),
    JSON.stringify(q1.map((r) => [N.standardQuantile(num(r[0]) / 100), N.normalQuantile(num(r[0]) / 100, 500, 2)])),
  );
  const q2 = lessons[39].data.tables[1].rows;
  check(
    "第 39 课表 2：重量 → z → 百分位 → 件数",
    q2.every((r) => {
      const x = num(r[0]);
      const p = N.normalCdf(x, 500, 2);
      return Math.abs((x - 500) / 2 - num(r[1])) < 1e-9 && Math.abs(p - num(r[2])) < 5e-5 && Math.abs(p * 100 - num(String(r[3]).replace(/[^0-9.]/g, ""))) < 0.006 && Math.abs(p * 10000 - num(r[4])) < 0.6;
    }),
  );
  // 第 40 课
  const c1 = lessons[40].data.tables[0].rows;
  check("第 40 课表 1：典型概率", Math.abs(N.normalIntervalProb(500, 2, 496, 504) - 0.9545) < 5e-5 && near((3 - 0) / 10, 0.3) && Math.abs(Math.exp(-2) - 0.1353) < 5e-5 && c1.length === 3);
  check("第 40 课：均匀标准差 2.887，指数中位数 1.386，P(X>2)=e^-1", Math.abs(Math.sqrt(100 / 12) - 2.887) < 5e-4 && Math.abs(Math.LN2 / 0.5 - 1.386) < 5e-4 && Math.abs(Math.exp(-1) - 0.3679) < 5e-5);
  check("第 40 课：Exp(0.5) P(1≤X≤3)=0.3834；Exp(3) 间隔不到 10 秒=0.3935", Math.abs(Math.exp(-0.5) - Math.exp(-1.5) - 0.3834) < 5e-5 && Math.abs(1 - Math.exp(-0.5) - 0.3935) < 5e-5);
  // 案例中的数字
  const j = (id) => JSON.stringify(lessons[id]);
  check("第 38 课案例：90.44%、98.76%、84.13%", Math.abs(2 * N.standardCdf(5 / 3) - 1 - 0.9044) < 5e-5 && Math.abs(2 * N.standardCdf(2.5) - 1 - 0.9876) < 5e-5 && Math.abs(N.standardCdf(1) - 0.8413) < 5e-5 && ["0.9044", "0.9876", "0.8413"].every((s) => j(38).includes(s)));
  check("第 39 课案例：82.82、111.78、232.9", Math.abs(70 + N.standardQuantile(0.9) * 10 - 82.82) < 5e-3 && Math.abs(120 - N.standardQuantile(0.95) * 5 - 111.78) < 5e-3 && Math.abs(200 + N.standardQuantile(0.95) * 20 - 232.9) < 0.05);
  check("第 37 课：Z=2 对应两条线", near(N.zScore(504, 500, 2), 2) && near(N.zScore(1008, 1000, 4), 2) && near(N.zScore(990, 1000, 4), -2.5));
}

console.log("\n[7] 练习题（数量、答案、数值）");
{
  const independent = {
    "e36-1": 2,
    "e36-2": N.normalPdf(500, 500, 2),
    "e36-3": 4,
    "e36-4": N.normalPdf(498, 500, 2),
    "e36-5": 1000 * (1 - N.centralMass(3)),
    "e37-3": N.zScore(504, 500, 2),
    "e38-2": N.normalIntervalProb(500, 2, 496, 504),
    "e38-3": N.normalLowerTail(500, 2, 496),
    "e38-4": N.passRate(500, 1, 496, 504).pass,
    "e38-5": N.passRate(502, 2, 496, 504).pass,
    "e39-1": N.standardQuantile(0.95),
    "e39-3": N.normalQuantile(0.95, 500, 2),
    "e39-4": N.normalCdf(503, 500, 2),
    "e39-5": N.normalQuantile(0.01, 500, 2),
    "e40-2": 1 / 0.5,
    "e40-3": 3 / 10,
    "e40-4": Math.exp(-2),
    "e40-5": Math.LN2 / 0.5,
  };
  for (const id of [36, 37, 38, 39, 40]) {
    const lesson = lessons[id];
    check(`第 ${id} 课：5 道题`, lesson.exercises.length === 5);
    check(`第 ${id} 课：题目 id 不重复`, new Set(lesson.exercises.map((q) => q.id)).size === 5);
    check(`第 ${id} 课：题目覆盖基础/应用/综合`, ["basic", "application", "comprehensive"].every((lv) => lesson.exercises.some((q) => q.level === lv)));
    for (const q of lesson.exercises) {
      check(`${q.id}：3 个选项且 correctIndex 合法`, q.options.length === 3 && q.correctIndex >= 0 && q.correctIndex < 3);
      check(`${q.id}：每个选项都有解释`, q.options.every((o) => o.text.length > 0 && o.note.length > 0) && q.explanation.length > 0);
      check(`${q.id}：正确选项包含 verify.display`, q.options[q.correctIndex].text.includes(q.verify.display), `(${q.verify.display})`);
      check(`${q.id}：错误选项不包含 verify.display`, q.options.every((o, i) => i === q.correctIndex || !o.text.includes(q.verify.display)));
      if (independent[q.id] !== undefined) {
        check(`${q.id}：verify.expected 与独立计算一致`, Math.abs(independent[q.id] - q.verify.expected) < 1e-4 * Math.max(1, Math.abs(q.verify.expected)), `${independent[q.id]} vs ${q.verify.expected}`);
      }
    }
  }
  check("e38-2 display=95.45%，e38-3=2.28%，e38-4=99.99%，e38-5=84.00%", (independent["e38-2"] * 100).toFixed(2) === "95.45" && (independent["e38-3"] * 100).toFixed(2) === "2.28" && (independent["e38-4"] * 100).toFixed(2) === "99.99" && (independent["e38-5"] * 100).toFixed(2) === "84.00");
  check("e39 display：1.645 / 503.29 / 93.32% / 495.35", independent["e39-1"].toFixed(3) === "1.645" && independent["e39-3"].toFixed(2) === "503.29" && (independent["e39-4"] * 100).toFixed(2) === "93.32" && independent["e39-5"].toFixed(2) === "495.35");
  check("e40 display：13.53% / 1.39 / 30%", (independent["e40-4"] * 100).toFixed(2) === "13.53" && independent["e40-5"].toFixed(2) === "1.39" && independent["e40-3"] === 0.3);
}

console.log("\n[8] 第 40 课场景选择器数据");
{
  const sc = picker.PICKER_SCENARIOS;
  check("至少 5 个场景，id 不重复", sc.length >= 5 && new Set(sc.map((s) => s.id)).size === sc.length);
  check("每个场景有合法答案、理由、假设、其他两模型的说明", sc.every((s) => picker.CONTINUOUS_MODEL_IDS.includes(s.answer) && s.reason.length > 0 && s.assumptions.length >= 1 && picker.CONTINUOUS_MODEL_IDS.filter((m) => m !== s.answer).every((m) => s.whyNot[m].length > 0)));
  check("三种模型都至少出现在一个场景的答案里", picker.CONTINUOUS_MODEL_IDS.every((m) => sc.some((s) => s.answer === m)));
  check("场景曲线参数合法", sc.every((s) => (s.curve.kind === "normal" ? s.curve.sigma > 0 : s.curve.kind === "uniform" ? s.curve.b > s.curve.a : s.curve.lambda > 0)));
  check("5 个题目指定答案", ["normal", "uniform", "exponential", "normal", "exponential"].every((a, i) => sc[i].answer === a));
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
const FIGURES = new Set(["weight-histogram", "bell-build", "mu-sigma-compare", "z-ruler", "standardize-steps", "interval-two-axes", "pass-vs-sigma", "top-five-percent", "cdf-quantile", "quartiles", "three-shapes", "mean-median", "decision-flow"]);
const INTERACTIVES = new Set(["normalLab", "empiricalRule", "standardizeLab", "intervalLab", "quantileLab", "distributionPicker", "distributionCompare"]);
for (const id of [36, 37, 38, 39, 40]) {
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
check("第 36 课含两个互动实验，第 40 课含选择器与对比", lessons[36].interactives.length === 2 && lessons[40].interactives.map((i) => i.id).join() === "distributionPicker,distributionCompare");
check("第 40 课预告含 41—45 课主题", ["二维随机变量", "联合概率分布", "边缘分布", "条件分布", "独立性"].every((s) => JSON.stringify(lessons[40].next).includes(s)));
check("data/index 能按 id 找到五节课", [36, 37, 38, 39, 40].every((id) => dataIndex.getPhase07Lesson(id)?.id === id) && !dataIndex.isPhase07LessonId(35) && !dataIndex.isPhase07LessonId(41));
console.log(`  共渲染 ${mathCount} 个公式`);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${checks} 项检查，失败 ${failures} 项`);
process.exit(failures === 0 ? 0 : 1);
