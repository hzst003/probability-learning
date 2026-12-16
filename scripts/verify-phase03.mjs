/**
 * 第 16–20 课（条件概率与概率计算）数值与内容验证脚本。
 * 运行：node scripts/verify-phase03.mjs
 *
 * 1. 用“造出整批产品再逐个数”的穷举方式，独立重新算出所有课程用到的概率；
 * 2. 校验 utils/probability.ts 里的公式函数与穷举结果一致（页面计算器用的就是这些函数）；
 * 3. 校验每课的练习题：数量、题型、答案数值、选项解析；
 * 4. 用 KaTeX 渲染所有公式，确认没有语法错误。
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

// ---------- 把 TS 转成临时 mjs 以便直接 import ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase03-"));
async function load(relPath, outName) {
  const source = fs.readFileSync(relPath, "utf8");
  const out = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const outPath = path.join(tmp, outName);
  fs.writeFileSync(outPath, out);
  return import(pathToFileURL(outPath).href);
}

const base = "features/probability/phase03";
const P = await load(`${base}/utils/probability.ts`, "probability.mjs");
const lessonModules = {};
for (const id of [16, 17, 18, 19, 20]) {
  const mod = await load(`${base}/data/lesson${id}.ts`, `lesson${id}.mjs`);
  lessonModules[id] = mod[`lesson${id}`];
}

// ---------- 精确分数（BigInt），避免浮点误差影响“穷举”结论 ----------
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}
class Frac {
  constructor(n, d = 1n) {
    n = BigInt(n);
    d = BigInt(d);
    if (d < 0n) [n, d] = [-n, -d];
    const g = gcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  add(o) {
    return new Frac(this.n * o.d + o.n * this.d, this.d * o.d);
  }
  sub(o) {
    return new Frac(this.n * o.d - o.n * this.d, this.d * o.d);
  }
  mul(o) {
    return new Frac(this.n * o.n, this.d * o.d);
  }
  div(o) {
    return new Frac(this.n * o.d, this.d * o.n);
  }
  num() {
    return Number(this.n) / Number(this.d);
  }
  toString() {
    return `${this.n}/${this.d}`;
  }
}
const F = (n, d = 1) => new Frac(n, d);

// ============================================================
// [1] 第 16 课：条件概率（造出 1000 个产品逐个数）
// ============================================================
console.log("\n[1] 第 16 课：条件概率");
{
  // 每个产品 = { weld: 是否有焊接问题 A, fault: 是否故障 B }
  const products = [];
  const add = (count, weld, fault) => {
    for (let i = 0; i < count; i += 1) products.push({ weld, fault });
  };
  add(60, true, true);
  add(40, false, true); // 故障 100 个 = 60 + 40
  add(20, true, false); // 补充数据：未故障但有焊接问题
  add(880, false, false);
  const count = (pred) => products.filter(pred).length;

  check("产品总数 1000", products.length === 1000);
  check("故障 100 个", count((p) => p.fault) === 100);
  check("故障且有焊接问题 60 个", count((p) => p.fault && p.weld) === 60);
  check("有焊接问题共 80 个", count((p) => p.weld) === 80);
  check("未故障 900 个", count((p) => !p.fault) === 900);
  check("P(A)=0.08", F(count((p) => p.weld), 1000).num() === 0.08);
  check("P(B)=0.1", F(count((p) => p.fault), 1000).num() === 0.1);
  check("P(A∩B)=0.06", near(F(count((p) => p.fault && p.weld), 1000).num(), 0.06));
  // 条件概率：先把范围缩小到 B，再数
  const inB = products.filter((p) => p.fault);
  const pAGivenB = F(inB.filter((p) => p.weld).length, inB.length);
  check("穷举 P(A|B)=60/100=0.6", pAGivenB.toString() === "3/5");
  const inA = products.filter((p) => p.weld);
  const pBGivenA = F(inA.filter((p) => p.fault).length, inA.length);
  check("穷举 P(B|A)=60/80=0.75", pBGivenA.toString() === "3/4");
  check("P(A|B) ≠ P(B|A)", pAGivenB.toString() !== pBGivenA.toString());
  // 公式：P(A∩B)/P(B)
  const viaFormula = F(60, 1000).div(F(100, 1000));
  check("公式 P(A∩B)/P(B) 与缩小范围计数一致", viaFormula.toString() === pAGivenB.toString());
  check("未故障中有焊接问题 20/900≈0.0222", near(20 / 900, 0.02222222, 1e-6));

  const s = P.summarizeContingency(P.LESSON16_TABLE);
  check("utils summarizeContingency pA", near(s.pA, 0.08));
  check("utils summarizeContingency pB", near(s.pB, 0.1));
  check("utils summarizeContingency P(A|B)", near(s.pAGivenB, 0.6));
  check("utils summarizeContingency P(B|A)", near(s.pBGivenA, 0.75));
  check("utils P(B)=0 时条件概率为 null", P.conditionalProbability(0, 0) === null);

  // 夜班案例：500 件，夜班 200，白班 300；不合格 25（夜班 15、白班 10）
  const batch = [];
  for (let i = 0; i < 200; i += 1) batch.push({ night: true, bad: i < 15 });
  for (let i = 0; i < 300; i += 1) batch.push({ night: false, bad: i < 10 });
  const bad = batch.filter((x) => x.bad);
  const night = batch.filter((x) => x.night);
  check("夜班案例 P(夜班|不合格)=15/25=0.6", F(bad.filter((x) => x.night).length, bad.length).num() === 0.6);
  check("夜班案例 P(不合格|夜班)=15/200=0.075", F(night.filter((x) => x.bad).length, night.length).num() === 0.075);
  check("夜班案例 P(不合格)=25/500=0.05", F(bad.length, batch.length).num() === 0.05);
  check("夜班案例 P(夜班)=0.4", F(night.length, batch.length).num() === 0.4);
}

// ============================================================
// [2] 第 17 课：乘法公式（枚举所有先后抽取顺序）
// ============================================================
console.log("\n[2] 第 17 课：乘法公式");
{
  const N = 100;
  const D = 10; // 产品 0..9 为不合格品
  // 不放回、有顺序：枚举所有 (i,j)
  let seq2 = 0;
  let bad2 = 0;
  let bad1 = 0;
  for (let i = 0; i < N; i += 1) {
    if (i < D) bad1 += 1;
    for (let j = 0; j < N; j += 1) {
      if (j === i) continue;
      seq2 += 1;
      if (i < D && j < D) bad2 += 1;
    }
  }
  check("先后抽两件共 100×99=9900 种", seq2 === 9900);
  check("两件都不合格 10×9=90 种", bad2 === 90);
  check("P(两件都不合格，不放回)=90/9900=1/110", F(bad2, seq2).toString() === "1/110");
  check("P(A)=10/100", F(bad1, N).toString() === "1/10");
  check("乘法公式 P(A)P(B|A)=1/10×9/99=1/110", F(10, 100).mul(F(9, 99)).toString() === "1/110");
  check("1/110≈0.00909", near(1 / 110, 0.0090909, 1e-5));
  // 有放回：枚举 (i,j) 允许 i=j
  let rep2 = 0;
  for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) if (i < D && j < D) rep2 += 1;
  check("有放回两件都不合格 100/10000=0.01", F(rep2, N * N).num() === 0.01);
  // 不放回三件
  let seq3 = 0;
  let bad3 = 0;
  let good3 = 0;
  for (let i = 0; i < N; i += 1)
    for (let j = 0; j < N; j += 1) {
      if (j === i) continue;
      for (let k = 0; k < N; k += 1) {
        if (k === i || k === j) continue;
        seq3 += 1;
        if (i < D && j < D && k < D) bad3 += 1;
        if (i >= D && j >= D && k >= D) good3 += 1;
      }
    }
  check("三件共 100×99×98=970200 种", seq3 === 970200);
  check("三件都不合格 720 种", bad3 === 720);
  check("三件都不合格 =720/970200=2/2695", F(bad3, seq3).toString() === "2/2695");
  check("2/2695≈0.000742", near(2 / 2695, 0.000742115, 1e-5));
  check("三件都合格 704880/970200", good3 === 704880);
  check("三件都合格≈0.7265", near(good3 / seq3, 0.7265, 1e-4));
  check("拒收概率 1−0.7265≈0.2735", near(1 - good3 / seq3, 0.2735, 1e-4));
  // 两件都合格、至少一件不合格
  let good2 = 0;
  for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) if (i !== j && i >= D && j >= D) good2 += 1;
  check("两件都合格 =89/110", F(good2, seq2).toString() === "89/110");
  check("至少一件不合格 =21/110≈0.1909", F(1, 1).sub(F(good2, seq2)).toString() === "21/110");
  check("9/99=1/11", F(9, 99).toString() === "1/11");
  check("第 1 次抽到合格后第 2 次不合格 10/99≈0.1010", near(10 / 99, 0.10101, 1e-4));
  check("不放回 ≠ 有放回", F(bad2, seq2).num() !== F(rep2, N * N).num());

  // utils
  const noRep = P.twoDrawTree(100, 10, false);
  const rep = P.twoDrawTree(100, 10, true);
  check("utils 不放回 P(两件都不合格)", near(noRep.badBad, 1 / 110));
  check("utils 有放回 P(两件都不合格)", near(rep.badBad, 0.01));
  check(
    "utils 概率树四条路径之和为 1（不放回）",
    near(noRep.badBad + noRep.badGood + noRep.goodBad + noRep.goodGood, 1),
  );
  check(
    "utils 概率树四条路径之和为 1（有放回）",
    near(rep.badBad + rep.badGood + rep.goodBad + rep.goodGood, 1),
  );
  check("utils 不放回第 2 次（第 1 次不合格）=9/99", near(noRep.secondBadAfterBad, 9 / 99));
  check("utils 不放回第 2 次（第 1 次合格）=10/99", near(noRep.secondBadAfterGood, 10 / 99));
  check("utils 三件都不合格", near(P.allDefectiveDraws(100, 10, 3, false).joint, 2 / 2695));
  check("utils 三件都合格", near(P.allGoodDraws(100, 10, 3, false), good3 / seq3));
  check("utils 两件都合格有放回=0.81", near(P.allGoodDraws(100, 10, 2, true), 0.81));
  // 随机参数：概率树与枚举完全一致
  let fuzzOk = true;
  for (let trial = 0; trial < 60; trial += 1) {
    const total = 5 + Math.floor(Math.random() * 25);
    const defective = 1 + Math.floor(Math.random() * (total - 1));
    let cnt = 0;
    let all = 0;
    for (let i = 0; i < total; i += 1)
      for (let j = 0; j < total; j += 1) {
        if (i === j) continue;
        all += 1;
        if (i < defective && j < defective) cnt += 1;
      }
    const t = P.twoDrawTree(total, defective, false);
    if (!near(t.badBad, cnt / all)) fuzzOk = false;
    const sum = t.badBad + t.badGood + t.goodBad + t.goodGood;
    if (!near(sum, 1)) fuzzOk = false;
  }
  check("随机 60 组参数：不放回概率树与穷举一致且和为 1", fuzzOk);
}

// ============================================================
// [3] 第 18 课：全概率公式
// ============================================================
console.log("\n[3] 第 18 课：全概率公式");
{
  // 造出 10000 个产品
  const plants = [
    { name: "A", count: 5000, bad: 100 },
    { name: "B", count: 3000, bad: 90 },
    { name: "C", count: 2000, bad: 100 },
  ];
  const total = plants.reduce((a, p) => a + p.count, 0);
  const bad = plants.reduce((a, p) => a + p.bad, 0);
  check("总产量 10000", total === 10000);
  check("三线不合格品 100、90、100", plants.map((p) => p.bad).join(",") === "100,90,100");
  check("不合格品共 290", bad === 290);
  check("整体不合格率 290/10000=0.029", F(bad, total).num() === 0.029);
  check("各线不合格率 2%、3%、5%", plants.every((p, i) => near(p.bad / p.count, [0.02, 0.03, 0.05][i])));
  check("各线占比 50%、30%、20%", plants.every((p, i) => near(p.count / total, [0.5, 0.3, 0.2][i])));
  // 全概率公式（精确分数）
  const tp = F(50, 100).mul(F(2, 100)).add(F(30, 100).mul(F(3, 100))).add(F(20, 100).mul(F(5, 100)));
  check("全概率公式（精确分数）=29/1000", tp.toString() === "29/1000");
  check("0.01+0.009+0.01=0.029", near(0.01 + 0.009 + 0.01, 0.029));
  check("占比之和为 1（完备事件组）", F(50, 100).add(F(30, 100)).add(F(20, 100)).toString() === "1/1");
  check("简单平均 3.33% ≠ 2.9%", !near((0.02 + 0.03 + 0.05) / 3, 0.029, 1e-4));
  check("简单平均 ≈ 0.0333", near((0.02 + 0.03 + 0.05) / 3, 0.033333, 1e-5));

  const r = P.totalProbability(P.LESSON18_LINES);
  check("utils totalProbability = 0.029", near(r.total, 0.029));
  check("utils 占比之和 = 1 且合法", near(r.shareSum, 1) && r.valid);
  check("utils 贡献 0.01/0.009/0.01", near(r.contributions[0], 0.01) && near(r.contributions[1], 0.009) && near(r.contributions[2], 0.01));
  check("整体不合格率介于最小 2% 与最大 5% 之间", r.total > 0.02 && r.total < 0.05);
  const bad2 = P.totalProbability([
    { name: "x", share: 0.5, rate: 0.02 },
    { name: "y", share: 0.3, rate: 0.03 },
  ]);
  check("占比之和不为 1 时判定无效", !bad2.valid);

  // 随机占比（总和固定 100）与整数枚举
  let fuzz = true;
  for (let trial = 0; trial < 100; trial += 1) {
    const a = Math.floor(Math.random() * 101);
    const b = Math.floor(Math.random() * (101 - a));
    const c = 100 - a - b;
    const rates = [0, 1, 2].map(() => Math.floor(Math.random() * 201));
    const exact = F(a * rates[0] + b * rates[1] + c * rates[2], 100 * 1000).num();
    const res = P.totalProbability([
      { name: "A", share: a / 100, rate: rates[0] / 1000 },
      { name: "B", share: b / 100, rate: rates[1] / 1000 },
      { name: "C", share: c / 100, rate: rates[2] / 1000 },
    ]);
    if (!near(res.total, exact) || !res.valid) fuzz = false;
    const mn = Math.min(...[[a, rates[0]], [b, rates[1]], [c, rates[2]]].filter(([s]) => s > 0).map(([, x]) => x)) / 1000;
    const mx = Math.max(...[[a, rates[0]], [b, rates[1]], [c, rates[2]]].filter(([s]) => s > 0).map(([, x]) => x)) / 1000;
    if (res.total < mn - 1e-12 || res.total > mx + 1e-12) fuzz = false;
  }
  check("随机 100 组占比与不合格率：全概率结果与精确分数一致，且介于最小最大不合格率之间", fuzz);

  // 其他案例
  check("案例：30/30/40 占比 → 0.035", near(0.3 * 0.02 + 0.3 * 0.03 + 0.4 * 0.05, 0.035));
  check("案例：供应商 70/30 → 0.019", near(0.7 * 0.01 + 0.3 * 0.04, 0.019));
  check("案例：60/30/10 占比 → 0.026", near(0.6 * 0.02 + 0.3 * 0.03 + 0.1 * 0.05, 0.026));
  check("案例：简单平均 (1%+4%)/2=2.5%", near((0.01 + 0.04) / 2, 0.025));
}

// ============================================================
// [4] 第 19 课：贝叶斯公式
// ============================================================
console.log("\n[4] 第 19 课：贝叶斯公式");
{
  // 造出 10000 个产品，逐个判定
  const items = [];
  for (let i = 0; i < 10000; i += 1) {
    const isBad = i < 200; // 2%
    let positive;
    if (isBad) positive = i < 190; // 95% 检出
    else positive = i - 200 < 490; // 合格品中 5% 误报：9800×5%=490
    items.push({ isBad, positive });
  }
  const c = (pred) => items.filter(pred).length;
  const pos = items.filter((x) => x.positive);
  check("不合格 200 个", c((x) => x.isBad) === 200);
  check("不合格且阳性 190 个", c((x) => x.isBad && x.positive) === 190);
  check("不合格但阴性 10 个", c((x) => x.isBad && !x.positive) === 10);
  check("合格但阳性（误报）490 个", c((x) => !x.isBad && x.positive) === 490);
  check("合格且阴性 9310 个", c((x) => !x.isBad && !x.positive) === 9310);
  check("阳性共 680 个", pos.length === 680);
  check("阴性共 9320 个", c((x) => !x.positive) === 9320);
  const posterior = F(pos.filter((x) => x.isBad).length, pos.length);
  check("频数法后验 190/680=19/68", posterior.toString() === "19/68");
  check("19/68≈0.2794（27.94%）", near(19 / 68, 0.279412, 1e-5));
  check("阳性中误报占 490/680≈72.06%", near(490 / 680, 0.720588, 1e-5));
  check("阴性时不合格 10/9320≈0.00107", near(10 / 9320, 0.0010730, 1e-4));

  // 贝叶斯公式（精确分数）
  const prior = F(2, 100);
  const lik = F(95, 100);
  const fp = F(5, 100);
  const pPos = lik.mul(prior).add(fp.mul(F(1, 1).sub(prior)));
  check("P(B)=0.068=17/250", pPos.toString() === "17/250");
  check("0.95×0.02=0.019", lik.mul(prior).num() === 0.019);
  check("0.05×0.98=0.049", near(fp.mul(F(98, 100)).num(), 0.049));
  check("贝叶斯精确值 19/68", lik.mul(prior).div(pPos).toString() === "19/68");
  check("后验 > 先验", posterior.num() > prior.num());
  check("后验 < 灵敏度（基础发生率效应）", posterior.num() < lik.num());
  check("后验约为先验的 13.97 倍", near(posterior.num() / prior.num(), 13.97, 1e-3));

  const b = P.bayes({ prior: 0.02, sensitivity: 0.95, falsePositive: 0.05 });
  check("utils bayes P(+)=0.068", near(b.pPositive, 0.068));
  check("utils bayes 后验=19/68", near(b.posterior, 19 / 68));
  check("utils bayes 阴性后验=0.001/0.932", near(b.posteriorGivenNegative, 0.001 / 0.932));
  check("utils bayes 四类联合概率和为 1", near(b.truePositive + b.falsePositiveJoint + b.falseNegative + b.trueNegative, 1));
  const ft = P.frequencyTable(10000, { prior: 0.02, sensitivity: 0.95, falsePositive: 0.05 });
  check("utils 频数表 190/10/490/9310", ft.truePositive === 190 && ft.falseNegative === 10 && ft.falsePositive === 490 && ft.trueNegative === 9310);
  check("utils 频数表阳性 680", ft.positives === 680);

  // 不同基础发生率的后验
  const priors = [
    [0.01, 0.059, 0.0095 / 0.059],
    [0.02, 0.068, 19 / 68],
    [0.1, 0.14, 0.095 / 0.14],
    [0.2, 0.23, 0.19 / 0.23],
    [0.5, 0.5, 0.95],
  ];
  for (const [pr, expectedPos, expectedPost] of priors) {
    const rr = P.bayes({ prior: pr, sensitivity: 0.95, falsePositive: 0.05 });
    check(`先验 ${pr}: P(+)=${expectedPos}`, near(rr.pPositive, expectedPos));
    check(`先验 ${pr}: 后验=${expectedPost.toFixed(4)}`, near(rr.posterior, expectedPost));
  }
  check("先验 1% 后验≈16.10%", near(0.0095 / 0.059, 0.16102, 1e-4));
  check("先验 10% 后验≈67.86%", near(0.095 / 0.14, 0.67857, 1e-4));
  check("先验 20% 后验≈82.61%", near(0.19 / 0.23, 0.82609, 1e-4));
  // 先验越高，后验越高（单调）
  {
    let mono = true;
    let prev = -1;
    for (let k = 1; k <= 99; k += 1) {
      const rr = P.bayes({ prior: k / 100, sensitivity: 0.95, falsePositive: 0.05 });
      if (rr.posterior < prev) mono = false;
      prev = rr.posterior;
    }
    check("固定设备，先验从 1% 到 99% 时后验单调不减", mono);
  }

  // 案例 1：医学检测（患病率 1%、灵敏度 99%、误报 5%）
  {
    const ill = 100;
    const healthy = 9900;
    const tpc = 99;
    const fpc = 495;
    check("医学案例：阳性 594 人", tpc + fpc === 594);
    check("医学案例：后验 99/594=1/6", F(tpc, tpc + fpc).toString() === "1/6");
    const rr = P.bayes({ prior: 0.01, sensitivity: 0.99, falsePositive: 0.05 });
    check("医学案例 utils：P(+)=0.0594", near(rr.pPositive, 0.0594));
    check("医学案例 utils：后验=1/6", near(rr.posterior, 1 / 6));
    check("医学案例人数合计", ill + healthy === 10000);
  }
  // 案例 2：故障预警
  {
    const rr = P.bayes({ prior: 0.05, sensitivity: 0.9, falsePositive: 0.1 });
    check("预警案例 P(+)=0.14", near(rr.pPositive, 0.14));
    check("预警案例 后验=0.045/0.14≈0.3214", near(rr.posterior, 0.045 / 0.14));
    check("预警案例 误报占比≈67.86%", near(1 - rr.posterior, 0.678571, 1e-5));
  }
  // 案例 3 与第 5 题：两次独立阳性（用 1,000,000 个产品枚举数量）
  {
    const pop = 1_000_000;
    const badN = pop * 0.02;
    const goodN = pop - badN;
    const badBoth = badN * 0.95 * 0.95;
    const goodBoth = goodN * 0.05 * 0.05;
    check("两次阳性：不合格 18050，合格 2450", near(badBoth, 18050) && near(goodBoth, 2450));
    const post2 = badBoth / (badBoth + goodBoth);
    check("两次阳性后验=18050/20500≈0.8805", near(post2, 0.880488, 1e-5));
    // 逐次更新法
    const post1 = 19 / 68;
    const upd = P.bayes({ prior: post1, sensitivity: 0.95, falsePositive: 0.05 });
    check("逐次更新（以 19/68 为新先验）与一次性计算一致", near(upd.posterior, post2));
    check("0.95×0.95=0.9025 不是后验", !near(0.9025, post2, 1e-3));
  }
  // 随机参数：公式与整数枚举一致
  {
    let ok = true;
    for (let trial = 0; trial < 100; trial += 1) {
      const priorK = 1 + Math.floor(Math.random() * 5000); // 万分点
      const sens = Math.floor(Math.random() * 1001); // 千分点
      const fpr = Math.floor(Math.random() * 501);
      const population = 10_000 * 1000; // 足够大，使所有乘积为整数
      const badN = (population * priorK) / 10000;
      const goodN = population - badN;
      const tpN = (badN * sens) / 1000;
      const fpN = (goodN * fpr) / 1000;
      const expected = tpN + fpN > 0 ? tpN / (tpN + fpN) : null;
      const rr = P.bayes({ prior: priorK / 10000, sensitivity: sens / 1000, falsePositive: fpr / 1000 });
      if (expected === null ? rr.posterior !== null : !near(rr.posterior, expected)) ok = false;
      if (rr.posterior !== null && (rr.posterior < 0 || rr.posterior > 1)) ok = false;
    }
    check("随机 100 组先验/灵敏度/误报率：贝叶斯结果与整数枚举一致，且在 0—1 之间", ok);
  }
}

// ============================================================
// [5] 第 20 课：独立事件
// ============================================================
console.log("\n[5] 第 20 课：独立事件");
{
  // 情形一：独立。10000 天，A 故障 200 天，B 故障 300 天，同时 6 天
  const days = [];
  const addDays = (count, a, b) => {
    for (let i = 0; i < count; i += 1) days.push({ a, b });
  };
  addDays(6, true, true);
  addDays(194, true, false);
  addDays(294, false, true);
  addDays(9506, false, false);
  const cnt = (pred) => days.filter(pred).length;
  check("情形一：共 10000 天", days.length === 10000);
  check("情形一：A 故障 200 天", cnt((d) => d.a) === 200);
  check("情形一：B 故障 300 天", cnt((d) => d.b) === 300);
  check("情形一：同时故障 6 天", cnt((d) => d.a && d.b) === 6);
  const pA1 = F(cnt((d) => d.a), 10000);
  const pB1 = F(cnt((d) => d.b), 10000);
  const pAB1 = F(cnt((d) => d.a && d.b), 10000);
  check("情形一：P(A∩B)=P(A)P(B)=0.0006", pAB1.toString() === pA1.mul(pB1).toString() && pAB1.num() === 0.0006);
  check("情形一：P(B|A)=6/200=P(B)=0.03", F(6, 200).toString() === pB1.toString());
  check("情形一：P(A|B)=6/300=P(A)=0.02", F(6, 300).toString() === pA1.toString());
  check("P(A∪B)=0.0494", near(pA1.add(pB1).sub(pAB1).num(), 0.0494));
  check("枚举 A∪B 天数=494", cnt((d) => d.a || d.b) === 494);

  // 情形二：共用电源
  const days2 = [];
  const addDays2 = (count, a, b) => {
    for (let i = 0; i < count; i += 1) days2.push({ a, b });
  };
  addDays2(100, true, true);
  addDays2(100, true, false);
  addDays2(200, false, true);
  addDays2(9600, false, false);
  const cnt2 = (pred) => days2.filter(pred).length;
  check("情形二：共 10000 天", days2.length === 10000);
  check("情形二：A 故障 200 天，B 故障 300 天", cnt2((d) => d.a) === 200 && cnt2((d) => d.b) === 300);
  check("情形二：同时故障 100 天", cnt2((d) => d.a && d.b) === 100);
  const pA2 = F(200, 10000);
  const pB2 = F(300, 10000);
  const pAB2 = F(100, 10000);
  check("情形二：P(A∩B)=0.01 ≠ P(A)P(B)=0.0006", pAB2.num() === 0.01 && pA2.mul(pB2).num() !== 0.01);
  check("情形二：P(B|A)=100/200=0.5 ≠ 0.03", pAB2.div(pA2).toString() === "1/2");
  check("情形二：P(A|B)=100/300=1/3 ≠ 0.02", pAB2.div(pB2).toString() === "1/3");
  check("情形二：联合概率是独立值的 16.67 倍", near(pAB2.num() / pA2.mul(pB2).num(), 16.6667, 1e-4));

  // 三台机器：枚举 2³ 种结果
  const rates = [0.02, 0.03, 0.05];
  let allFail = 0;
  let noFail = 0;
  for (let mask = 0; mask < 8; mask += 1) {
    let w = 1;
    for (let i = 0; i < 3; i += 1) w *= mask & (1 << i) ? rates[i] : 1 - rates[i];
    if (mask === 7) allFail += w;
    if (mask === 0) noFail += w;
  }
  check("三台同时故障 0.00003", near(allFail, 0.00003, 1e-6));
  check("三台都正常 0.90307", near(noFail, 0.90307));
  check("至少一台故障 0.09693", near(1 - noFail, 0.09693));
  check("两台都正常 0.9506", near(0.98 * 0.97, 0.9506));
  check("utils atLeastOneIndependent", near(P.atLeastOneIndependent(rates), 0.09693));
  check("utils jointIndependent", near(P.jointIndependent(rates), 0.00003, 1e-6));

  // 互斥不独立
  const ex = P.checkIndependence({ pA: 0.02, pB: 0.03, pAB: 0 });
  check("互斥：P(A∪B)=0.05", near(ex.union, 0.05));
  check("互斥且概率>0 → 不独立", ex.mutuallyExclusive && !ex.independent && ex.valid);
  check("互斥：P(B|A)=0", ex.pBGivenA === 0);

  // utils
  const ind = P.checkIndependence({ pA: 0.02, pB: 0.03, pAB: 0.02 * 0.03 });
  check("utils 独立情形判定为独立", ind.independent && ind.valid);
  check("utils 独立：P(A|B)=0.02", near(ind.pAGivenB, 0.02));
  check("utils 独立：P(A∪B)=0.0494", near(ind.union, 0.0494));
  const sh = P.checkIndependence(P.sharedPowerModel(0.02, 0.03, 0.01));
  check("utils 共用电源判定为不独立", !sh.independent && sh.valid);
  check("utils 共用电源 P(B|A)=0.5", near(sh.pBGivenA, 0.5));
  check("utils 合法范围：P(A∩B) ≤ min(P(A),P(B))", P.checkIndependence({ pA: 0.02, pB: 0.03, pAB: 0.05 }).valid === false);
  check("utils 合法范围：P(A∩B) ≥ P(A)+P(B)−1", P.checkIndependence({ pA: 0.9, pB: 0.9, pAB: 0.5 }).valid === false);
  check("utils 概率大于 1 判定不合法", P.checkIndependence({ pA: 1.2, pB: 0.5, pAB: 0.1 }).valid === false);
  check("案例：P(A)=0.4,P(B)=0.5,P(A∩B)=0.2 → 独立", P.checkIndependence({ pA: 0.4, pB: 0.5, pAB: 0.2 }).independent);
  check("案例：独立 0.2,0.3 → P(A∪B)=0.44", near(P.checkIndependence({ pA: 0.2, pB: 0.3, pAB: 0.06 }).union, 0.44));
  // 枚举：独立 ⇔ 三个等价条件
  {
    let ok = true;
    for (let trial = 0; trial < 200; trial += 1) {
      // 在整数 4 格表上随机生成
      const n11 = Math.floor(Math.random() * 50);
      const n10 = Math.floor(Math.random() * 50);
      const n01 = Math.floor(Math.random() * 50);
      const n00 = Math.floor(Math.random() * 50) + 1;
      const total = n11 + n10 + n01 + n00;
      const nA = n11 + n10;
      const nB = n11 + n01;
      if (nA === 0 || nB === 0) continue;
      const exactIndep = F(n11, total).toString() === F(nA, total).mul(F(nB, total)).toString();
      const cond1 = F(n11, nB).toString() === F(nA, total).toString(); // P(A|B)=P(A)
      const cond2 = F(n11, nA).toString() === F(nB, total).toString(); // P(B|A)=P(B)
      const lib = P.checkIndependence({ pA: nA / total, pB: nB / total, pAB: n11 / total }).independent;
      if (exactIndep !== cond1 || exactIndep !== cond2 || exactIndep !== lib) ok = false;
    }
    check("随机 200 个四格表：三个独立判据与 utils 判定完全一致", ok);
  }

  // 圆形面积（韦恩图的比例）
  {
    const rA = 65.4;
    const rB = 73.1;
    const target = 60 * 168;
    const d = P.distanceForOverlap(rA, rB, target);
    check("韦恩图：求得的圆心距使重叠面积等于目标", near(P.circleOverlapArea(rA, rB, d), target, 1e-6));
    // 数值积分验证重叠面积公式
    let area = 0;
    const steps = 20000;
    const x0 = -rB;
    const x1 = d + rA;
    const dx = (x1 - x0) / steps;
    for (let i = 0; i < steps; i += 1) {
      const x = x0 + (i + 0.5) * dx;
      const hB = rB * rB - x * x;
      const hA = rA * rA - (x - d) * (x - d);
      if (hA > 0 && hB > 0) area += 2 * Math.min(Math.sqrt(hA), Math.sqrt(hB)) * dx;
    }
    check("韦恩图：重叠面积公式与数值积分一致", near(area, target, 1e-3));
  }
}

// ============================================================
// [6] 练习题：独立重算每题答案
// ============================================================
console.log("\n[6] 练习题结构与答案");

// 每道题的“独立算法”：不使用课程数据里的 expected，而是从原始数据重新算
const independent = {
  "l16-q1": () => F(60, 100).num(),
  "l16-q2": () => F(60, 80).num(),
  "l16-q3": () => F(15, 25).num(),
  "l16-q4": () => F(15, 200).num(),
  "l16-q5": () => F(6, 8).num() - F(6, 10).num(),
  "l17-q1": () => F(9, 99).num(),
  "l17-q2": () => F(10, 100).mul(F(10, 100)).num(),
  "l17-q3": () => F(90, 100).mul(F(89, 99)).mul(F(88, 98)).num(),
  "l17-q4": () => F(1).sub(F(90, 100).mul(F(89, 99))).num(),
  "l17-q5": () => F(10, 100).mul(F(9, 99)).mul(F(8, 98)).num(),
  "l18-q1": () => F(50 * 20 + 30 * 30 + 20 * 50, 100 * 1000).num(),
  "l18-q2": () => F(100 - 40 - 35, 100).num(),
  "l18-q3": () => F(60 * 10 + 40 * 40, 100 * 1000).num(),
  "l18-q4": () => F(50 * 20 + 40 * 30 + 10 * 50, 100 * 1000).num(),
  "l18-q5": () => F(20 * 20 + 30 * 30 + 50 * 50, 100 * 1000).num(),
  "l19-q1": () => F(95, 100).mul(F(2, 100)).add(F(5, 100).mul(F(98, 100))).num(),
  "l19-q2": () => 190 + 490,
  "l19-q3": () => F(99, 594).num(),
  "l19-q4": () => F(950, 1400).num(),
  "l19-q5": () => F(18050, 20500).num(),
  "l20-q1": () => F(2, 100).mul(F(3, 100)).num(),
  "l20-q2": () => F(2, 10).div(F(5, 10)).num(),
  "l20-q3": () => 1 - 0.98 * 0.97 * 0.95,
  "l20-q4": () => F(100, 200).num(),
  "l20-q5": () => 1 - 0.8 * 0.7,
};

const levelCount = { basic: 0, application: 0, comprehensive: 0 };
for (const id of [16, 17, 18, 19, 20]) {
  const lesson = lessonModules[id];
  console.log(`\n 第 ${id} 课：${lesson.title}`);
  check("题目数量为 5", lesson.exercises.length === 5);
  const levels = lesson.exercises.map((q) => q.level);
  check(
    "2 基础 + 2 应用 + 1 综合",
    levels.filter((l) => l === "basic").length === 2 &&
      levels.filter((l) => l === "application").length === 2 &&
      levels.filter((l) => l === "comprehensive").length === 1,
  );
  check("至少 2 个实际案例", lesson.cases.length >= 2);
  check("至少 2 个公式", lesson.formulas.length >= 2);
  check("至少 1 个逐步推导", lesson.derivations.length >= 1);
  check("至少 1 张数据表", lesson.data.tables.length >= 1);
  check("至少 1 个图形", lesson.figures.length >= 1);
  check("知识讲解条目 ≥ 10", lesson.knowledge.length >= 10, `got ${lesson.knowledge.length}`);
  check("对比表列数一致", lesson.comparison.rows.every((row) => row.length === lesson.comparison.headers.length));
  check(
    "数据表列数一致",
    lesson.data.tables.every((t) => t.rows.every((row) => row.length === t.headers.length)),
  );
  check("题目 id 唯一", new Set(lesson.exercises.map((q) => q.id)).size === 5);
  check("总结包含 概念/公式/条件/常见错误", ["concepts", "formulas", "conditions", "pitfalls"].every((k) => lesson.summary[k].length > 0));
  check("课程编号与标题完整", lesson.id === id && lesson.title && lesson.english && lesson.question);

  for (const q of lesson.exercises) {
    levelCount[q.level] += 1;
    check(`${q.id}: 4 个选项且 correctIndex 有效`, q.options.length === 4 && q.correctIndex >= 0 && q.correctIndex < 4);
    check(`${q.id}: 每个选项都有解析（≥10 字）`, q.options.every((o) => o.text.length > 0 && o.note.length > 10));
    check(`${q.id}: 选项文本互不相同`, new Set(q.options.map((o) => o.text)).size === q.options.length);
    check(`${q.id}: 有详细解析`, q.explanation.length > 20);
    const recomputed = independent[q.id]?.();
    check(
      `${q.id}: 独立重算 ${recomputed} = 声明值 ${q.verify.expected}`,
      recomputed !== undefined && near(recomputed, q.verify.expected, 1e-9),
    );
    const correct = q.options[q.correctIndex];
    check(`${q.id}: 正确选项包含 "${q.verify.display}"`, correct.text.includes(q.verify.display));
    // 其他选项不应包含正确答案的显示文字
    const duplicated = q.options.filter((o, i) => i !== q.correctIndex && o.text.includes(q.verify.display));
    check(`${q.id}: 其他选项不含正确答案文字`, duplicated.length === 0);
    // 正确选项的解析要说明“为什么对”，且正确答案的解析不应以“错误”开头
    check(`${q.id}: 正确选项解析不含“错误”`, !correct.note.includes("错误"));
  }
}
console.log(`\n题型总计：基础 ${levelCount.basic}，应用 ${levelCount.application}，综合 ${levelCount.comprehensive}`);

// 数值范围检查：课程数据里出现的小数概率都必须在 0 到 1 之间
console.log("\n[7] 概率取值范围与课程数据一致性");
{
  const all = P.LESSON18_LINES.flatMap((l) => [l.share, l.rate]);
  check("第 18 课所有占比与不合格率在 0—1 之间", all.every((x) => x >= 0 && x <= 1));
  check("第 16 课四格表合计 1000", P.summarizeContingency(P.LESSON16_TABLE).total === 1000);
  for (const id of [16, 17, 18, 19, 20]) {
    const l = lessonModules[id];
    check(`第 ${id} 课所有 verify.expected 在合理范围`, l.exercises.every((q) => Number.isFinite(q.verify.expected)));
  }
  // 所有“概率型”练习的期望值（0<expected<=1 的）必须真的是概率
  const probQuestions = Object.entries(lessonModules).flatMap(([, l]) => l.exercises).filter((q) => q.verify.expected <= 1);
  check("概率型练习答案均在 0—1 之间", probQuestions.every((q) => q.verify.expected >= 0 && q.verify.expected <= 1));
}

// ============================================================
// [8] KaTeX 语法检查
// ============================================================
console.log("\n[8] KaTeX 语法检查");
function checkTex(label, tex) {
  try {
    katex.renderToString(tex, { throwOnError: true });
    return true;
  } catch (error) {
    console.log(`  FAIL ${label}: ${tex} -> ${error.message}`);
    failures += 1;
    return false;
  }
}
let texCount = 0;
function scanText(label, text) {
  if (typeof text !== "string") return;
  const parts = text.split("$");
  if (parts.length % 2 === 0) {
    console.log(`  FAIL ${label}: $ 符号数量为奇数: ${text}`);
    failures += 1;
    return;
  }
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      texCount += 1;
      checkTex(label, part);
    }
  });
}
function walk(label, value, key = "") {
  if (typeof value === "string") {
    scanText(label, value);
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => walk(`${label}[${i}]`, item, key));
  } else if (value && typeof value === "object") {
    for (const [k, item] of Object.entries(value)) {
      if (k === "verify") continue; // display 里可能含 LaTeX 片段，不当作公式渲染
      if (k === "latex" || k === "symbol") {
        texCount += 1;
        checkTex(`${label}.${k}`, item);
      } else if (
        (k === "substitution" || k === "formulas" || k === "tex") &&
        Array.isArray(item) &&
        item.every((entry) => typeof entry === "string")
      ) {
        item.forEach((tex, i) => {
          texCount += 1;
          checkTex(`${label}.${k}[${i}]`, tex);
        });
      } else {
        walk(`${label}.${k}`, item, k);
      }
    }
  }
}
for (const id of [16, 17, 18, 19, 20]) {
  walk(`lesson${id}`, lessonModules[id]);
}
console.log(`  已检查 ${texCount} 段公式`);

fs.rmSync(tmp, { recursive: true, force: true });

console.log(`\n共执行 ${checks} 项检查`);
console.log(failures === 0 ? "全部验证通过" : `共 ${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
