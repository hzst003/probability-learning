/**
 * 第 21–25 课（随机变量与离散分布）数值与内容验证脚本。
 * 运行：node scripts/verify-phase04.mjs
 *
 * 1. 用独立的整数/分数算法重新计算课程里用到的数值（期望 2.15、F(1)=0.30 …、伯努利 0.0475 等）；
 * 2. 校验 utils/random.ts 里页面实际调用的函数（分布列检验、抽样、模拟、统计）与独立结果一致，以及边界情况；
 * 3. 校验每课练习题的数量、答案下标、答案文字，并重新计算计算题的答案；
 * 4. 用 KaTeX 渲染所有公式，确认没有语法错误，也没有把中文直接写进数学模式。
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase04-"));
async function load(relPath, outName) {
  const source = fs.readFileSync(relPath, "utf8");
  const out = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const outPath = path.join(tmp, outName);
  fs.writeFileSync(outPath, out);
  return import(pathToFileURL(outPath).href);
}

const base = "features/probability/phase04";
const R = await load(`${base}/utils/random.ts`, "random.mjs");
const lessons = {};
for (const id of [21, 22, 23, 24, 25]) {
  const mod = await load(`${base}/data/lesson${id}.ts`, `lesson${id}.mjs`);
  lessons[id] = mod[`lesson${id}`];
}

/** 可重复的伪随机数发生器（线性同余），用于在脚本里检验模拟的统计性质 */
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// 用“百分数整数”做精确运算，避免浮点误差
const pct = [10, 20, 30, 25, 15]; // 第 23/24 课分布列，单位 1%
const xs = [0, 1, 2, 3, 4];

console.log("\n[1] 第 21 课：销售额");
{
  const sales = [3200, 2800, 4100, 3500, 5000];
  const total = sales.reduce((a, b) => a + b, 0);
  check("五天总销售额 18600", total === 18600);
  check("平均销售额 3720", total / 5 === 3720);
  check("最高 5000 / 最低 2800", Math.max(...sales) === 5000 && Math.min(...sales) === 2800);
  check("相差 2200", 5000 - 2800 === 2200);
  check("与平均数的差之和为 0", sales.reduce((a, s) => a + (s - 3720), 0) === 0);
  check("超过 4000 的天数 = 2", sales.filter((s) => s > 4000).length === 2);
  const stats = R.salesStats(sales);
  check("salesStats 平均/最大/最小", stats.mean === 3720 && stats.max === 5000 && stats.min === 2800 && stats.count === 5);
  const empty = R.salesStats([]);
  check("salesStats 空数组返回 NaN（页面显示 —）", empty.count === 0 && Number.isNaN(empty.mean));
  const rng = makeRng(2026);
  let inRange = true;
  let sum = 0;
  const N = 20000;
  for (let i = 0; i < N; i += 1) {
    const v = R.sampleDailySales(rng);
    if (!(v >= R.SALES_MIN && v <= R.SALES_MAX && v % 10 === 0)) inRange = false;
    sum += v;
  }
  check("模拟销售额都在 [1500,6500] 且是 10 的倍数", inRange);
  check(`模拟 ${N} 天平均值接近 3720（实际 ${(sum / N).toFixed(1)}）`, Math.abs(sum / N - 3720) < 30);
}

console.log("\n[2] 第 22 课：故障次数");
{
  const record = R.FAULT_RECORD;
  check("记录 20 天", record.length === 20);
  const counts = R.countValues(record, 4);
  check("天数 6,7,4,2,1（与课程表格一致）", counts.join(",") === "6,7,4,2,1");
  check("平均 25/20 = 1.25", record.reduce((a, b) => a + b, 0) === 25 && 25 / 20 === 1.25);
  const probs = [...R.FAULT_PROBS];
  check("理论概率合计 1", R.checkPmf(probs).valid);
  check("理论期望 1.26", near(R.expectation(R.FAULT_VALUES, probs), 1.26));
  check("P(X>=3) = 0.15", near(probs[3] + probs[4] + probs[5], 0.15));
  const c = R.simulateCounts(probs, 200000, makeRng(7));
  const sum = c.reduce((a, b) => a + b, 0);
  check("simulateCounts 次数合计 = n", sum === 200000);
  check(
    "模拟频率接近理论概率（误差 < 0.01）",
    c.every((v, i) => Math.abs(v / sum - probs[i]) < 0.01),
  );
  check("simulateCounts n=0 全为 0", R.simulateCounts(probs, 0).every((v) => v === 0));
  check("simulateCounts n 为负数/NaN 全为 0", R.simulateCounts(probs, -5).every((v) => v === 0) && R.simulateCounts(probs, Number.NaN).every((v) => v === 0));
}

console.log("\n[3] 第 23 课：分布列与期望");
{
  const probs = [...R.DEFAULT_SALES_PROBS];
  check("默认分布列 = 0.10,0.20,0.30,0.25,0.15", probs.join(",") === "0.1,0.2,0.3,0.25,0.15");
  check("百分数整数之和为 100", pct.reduce((a, b) => a + b, 0) === 100);
  check("checkPmf 默认合法", R.checkPmf(probs).valid);
  check("浮点相加也被判为 1（0.1+0.2+0.3+0.25+0.15）", R.checkPmf(probs).total === 1);
  const exactE = xs.reduce((a, x, i) => a + x * pct[i], 0) / 100;
  check("E(X) 精确计算 = 2.15", exactE === 2.15);
  check("expectation() = 2.15", near(R.expectation(R.SALES_COUNT_VALUES, probs), 2.15));
  check("P(X>=3) = 0.40", near(probs[3] + probs[4], 0.4));
  check("P(1<=X<=3) = 0.75", near(probs[1] + probs[2] + probs[3], 0.75));
  check("100 天总销量 215", xs.reduce((a, x, i) => a + x * pct[i], 0) === 215);
  const bad1 = R.checkPmf([0.1, 0.2, 0.3, 0.25, 0.2]);
  check("总和 1.05 被判为不合法且 gap=+0.05", !bad1.valid && !bad1.sumsToOne && near(bad1.gap, 0.05));
  const bad2 = R.checkPmf([0.5, 0.6, -0.1]);
  check("出现负数被判为不合法（即使总和为 1）", !bad2.valid && !bad2.nonNegative && bad2.sumsToOne);
  const bad3 = R.checkPmf([0.1, 0.2]);
  check("总和 0.3 少了 0.7", !bad3.valid && near(bad3.gap, -0.7));
  check("空数组总和为 0，不合法", !R.checkPmf([]).valid);
  check("roundTo(0.1+0.2)=0.3", R.roundTo(0.1 + 0.2, 6) === 0.3);
  check("fmtAuto(0.1)='0.10'，fmtAuto(2.15)='2.15'，fmtAuto(0.125)='0.125'", R.fmtAuto(0.1) === "0.10" && R.fmtAuto(2.15) === "2.15" && R.fmtAuto(0.125) === "0.125");
  // 抽样边界
  check("sampleIndex 总和为 0 时返回 -1", R.sampleIndex([0, 0, 0]) === -1 && R.sampleIndex([]) === -1);
  check("rng=0 选中第一个概率大于 0 的取值", R.sampleIndex([0, 0.5, 0.5], () => 0) === 1);
  check("rng=0.999999 选中最后一个", R.sampleIndex([0.5, 0.5, 0], () => 0.999999) === 1);
  check("总和不为 1 时按比例归一化（[1,1] 在 u=0.75 选第二个）", R.sampleIndex([1, 1], () => 0.75) === 1);
  const rng = makeRng(99);
  let neverZero = true;
  for (let i = 0; i < 5000; i += 1) {
    if (R.sampleIndex([0, 0.3, 0.7], rng) === 0) neverZero = false;
  }
  check("概率为 0 的取值永远不会被抽到", neverZero);
}

console.log("\n[4] 第 24 课：分布函数");
{
  const probs = [...R.DEFAULT_SALES_PROBS];
  const cum = [];
  pct.reduce((a, p) => {
    cum.push(a + p);
    return a + p;
  }, 0);
  const exact = [10, 30, 60, 85, 100];
  check("累计百分数 10,30,60,85,100", cum.join(",") === exact.join(","));
  const F = (x) => R.cdfAt(R.SALES_COUNT_VALUES, probs, x);
  check("F(1)=0.30", near(F(1), 0.3));
  check("F(2)=0.60", near(F(2), 0.6));
  check("F(3)=0.85", near(F(3), 0.85));
  check("F(4)=1", near(F(4), 1));
  check("F(0)=0.10", near(F(0), 0.1));
  check("F(2.5)=F(2)", F(2.5) === F(2));
  check("F(-1)=0", F(-1) === 0);
  check("F(10)=1", near(F(10), 1));
  check("P(1<X<=3)=F(3)-F(1)=0.55", near(F(3) - F(1), 0.55) && near(probs[2] + probs[3], 0.55));
  check("P(X>3)=1-F(3)=0.15=P(X=4)", near(1 - F(3), 0.15) && near(probs[4], 0.15));
  let monotone = true;
  let prev = -1;
  for (let x = -2; x <= 6; x = Math.round((x + 0.05) * 100) / 100) {
    const v = F(x);
    if (v < prev - 1e-12 || v < 0 || v > 1 + 1e-12) monotone = false;
    prev = v;
  }
  check("F 在 [-2,6] 上单调不减且在 [0,1] 内", monotone);
  const cumulative = R.cumulative(probs);
  check("cumulative() 与累计概率一致", cumulative.every((v, i) => near(v, exact[i] / 100)));
  // 不合法数据下 F 最终不到 1
  const badProbs = [0.1, 0.2, 0.3, 0.25, 0.05];
  check("总和 0.9 时 F(4)=0.9 ≠ 1", near(R.cdfAt(R.SALES_COUNT_VALUES, badProbs, 4), 0.9));
}

console.log("\n[5] 第 25 课：伯努利分布");
{
  const p = 0.95;
  check("P(X=1)=0.95，P(X=0)=0.05", near(R.bernoulliPmf(p, 1), 0.95) && near(R.bernoulliPmf(p, 0), 0.05));
  check("取值 0、1 之外概率为 0", R.bernoulliPmf(p, 2) === 0 && R.bernoulliPmf(p, 0.5) === 0);
  const general = (x) => p ** x * (1 - p) ** (1 - x);
  check("公式 p^x(1-p)^(1-x) 与实现一致", near(general(1), R.bernoulliPmf(p, 1)) && near(general(0), R.bernoulliPmf(p, 0)));
  check("E(X)=0.95", R.bernoulliMean(p) === 0.95);
  check("D(X)=0.0475", near(R.bernoulliVariance(p), 0.0475));
  check("用定义算方差：E(X^2)-E(X)^2 = 0.95-0.9025 = 0.0475", near(0.95 - 0.95 ** 2, 0.0475));
  check("expectation/variance 通用函数一致", near(R.expectation([0, 1], [0.05, 0.95]), 0.95) && near(R.variance([0, 1], [0.05, 0.95]), 0.0475));
  check("p=0.9 时 D=0.09", near(R.bernoulliVariance(0.9), 0.09));
  check("p=0.99 时 D=0.0099", near(R.bernoulliVariance(0.99), 0.0099));
  check("p=0.5 时方差最大 0.25", near(R.bernoulliVariance(0.5), 0.25));
  check("10000 件 × 0.05 = 500 件不合格", Math.round(10000 * 0.05) === 500);
  check("0.03×0.97=0.0291", near(R.bernoulliVariance(0.03), 0.0291));

  // 模拟
  const all = R.inspectProducts(1, 1000, makeRng(1));
  check("p=1 时全部合格", all.prefix[1000] === 1000);
  const none = R.inspectProducts(0, 1000, makeRng(1));
  check("p=0 时全部不合格", none.prefix[1000] === 0);
  const zero = R.inspectProducts(0.5, 0, makeRng(1));
  check("n=0 时结果为空、prefix=[0]", zero.results.length === 0 && zero.prefix.length === 1 && zero.prefix[0] === 0);
  const clampLow = R.inspectProducts(-3, 50, makeRng(1));
  const clampHigh = R.inspectProducts(7, 50, makeRng(1));
  check("p 超出 [0,1] 时被限制", clampLow.prefix[50] === 0 && clampHigh.prefix[50] === 50);
  for (const n of [10, 100, 1000, 10000]) {
    const r = R.inspectProducts(0.95, n, makeRng(n));
    let count = 0;
    for (let i = 0; i < n; i += 1) count += r.results[i];
    check(`n=${n}：prefix 末项 = 合格数 (${count})`, r.prefix[n] === count && r.results.length === n);
  }
  const big = R.inspectProducts(0.95, 100000, makeRng(42));
  check(`100000 件实际合格率接近 0.95（${(big.prefix[100000] / 100000).toFixed(4)}）`, Math.abs(big.prefix[100000] / 100000 - 0.95) < 0.005);
  const part = R.inspectProducts(0.3, 5000, makeRng(5));
  let ok = true;
  for (let k = 1; k <= 5000; k += 1) if (part.prefix[k] - part.prefix[k - 1] !== part.results[k - 1]) ok = false;
  check("prefix 与 results 逐项一致", ok);
}

console.log("\n[6] 练习题");
const exerciseCount = 5;
for (const id of [21, 22, 23, 24, 25]) {
  const lesson = lessons[id];
  check(`第 ${id} 课：${exerciseCount} 道题`, lesson.exercises.length === exerciseCount);
  const ids = new Set(lesson.exercises.map((q) => q.id));
  check(`第 ${id} 课：题目 id 不重复`, ids.size === lesson.exercises.length);
  for (const q of lesson.exercises) {
    const good =
      q.options.length === 3 &&
      q.correctIndex >= 0 &&
      q.correctIndex < q.options.length &&
      q.options.every((o) => o.text.length > 0 && o.note.length > 0) &&
      q.explanation.length > 0;
    check(`${q.id}：选项/解析完整`, good);
    check(
      `${q.id}：正确选项包含 verify.display`,
      q.options[q.correctIndex].text.includes(q.verify.display),
      `(${q.verify.display})`,
    );
    const distinct = new Set(q.options.map((o) => o.text));
    check(`${q.id}：选项互不相同`, distinct.size === q.options.length);
  }
}

// 计算题：独立重新计算
const exp = (vals, ps) => vals.reduce((a, v, i) => a + v * ps[i], 0);
{
  const q = Object.fromEntries(Object.values(lessons).flatMap((l) => l.exercises.map((e) => [e.id, e])));
  check("e23-1：E=0*0.2+1*0.5+2*0.3=1.1", near(exp([0, 1, 2], [0.2, 0.5, 0.3]), q["e23-1"].verify.expected));
  check("e23-2：0.25+0.25+0.5=1 合法，其余不合法", R.checkPmf([0.25, 0.25, 0.5]).valid && !R.checkPmf([0.2, 0.3, 0.4]).valid && !R.checkPmf([0.5, 0.6, -0.1]).valid);
  check("e23-3：a=1-0.1-0.4-0.2=0.3", near(1 - 0.1 - 0.4 - 0.2, q["e23-3"].verify.expected));
  check("e23-4：E=3.0", near(exp([1, 2, 3, 4], [0.1, 0.2, 0.3, 0.4]), q["e23-4"].verify.expected));
  check("e23-5：E=0.7", near(exp([0, 1, 2], [0.5, 0.3, 0.2]), q["e23-5"].verify.expected));
  const dist = R.DEFAULT_SALES_PROBS;
  check("e24-1：F(1)=0.30", near(R.cdfAt(R.SALES_COUNT_VALUES, dist, 1), q["e24-1"].verify.expected));
  check("e24-2：F(2.5)=0.60", near(R.cdfAt(R.SALES_COUNT_VALUES, dist, 2.5), q["e24-2"].verify.expected));
  check("e24-3：P(X>3)=0.15", near(1 - R.cdfAt(R.SALES_COUNT_VALUES, dist, 3), q["e24-3"].verify.expected));
  check(
    "e24-4：P(1<X<=3)=0.55",
    near(R.cdfAt(R.SALES_COUNT_VALUES, dist, 3) - R.cdfAt(R.SALES_COUNT_VALUES, dist, 1), q["e24-4"].verify.expected),
  );
  check("e25-1：P(X=1)=0.9", near(R.bernoulliPmf(0.9, 1), q["e25-1"].verify.expected));
  check("e25-2：P(X=0)=0.1", near(R.bernoulliPmf(0.9, 0), q["e25-2"].verify.expected));
  check("e25-3：取值集合有 2 个元素", q["e25-3"].verify.expected === 2);
  check("e25-4：E(X)=0.9", near(R.bernoulliMean(0.9), q["e25-4"].verify.expected));
  check("e25-5：D(X)=0.09", near(R.bernoulliVariance(0.9), q["e25-5"].verify.expected));
  check("e21-5：2+3=5", 2 + 3 === q["e21-5"].verify.expected);
  check("e22-3：0..50 共 51 个取值", Array.from({ length: 51 }, (_, i) => i).length === q["e22-3"].verify.expected);
}

console.log("\n[7] 课程结构与公式");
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
    for (const [k, v] of Object.entries(value)) {
      walk(v, `${where}.${k}`, k);
    }
  }
}
for (const id of [21, 22, 23, 24, 25]) {
  const lesson = lessons[id];
  walk(lesson, `lesson${id}`);
  const required = ["intro", "problems", "data", "concepts", "basics", "derivations", "formulas", "figures", "interactive", "cases", "exercises", "summary", "next"];
  check(`第 ${id} 课含 12 步所需全部字段`, required.every((k) => lesson[k] !== undefined && (!Array.isArray(lesson[k]) || lesson[k].length > 0)));
  check(`第 ${id} 课：每个推导都有步骤和结论`, lesson.derivations.every((d) => d.steps.length > 0 && d.conclusion.length > 0));
  check(`第 ${id} 课：每个公式都解释符号并代入数字`, lesson.formulas.every((f) => f.symbols.length > 0 && f.substitution.length > 0));
  check(`第 ${id} 课：id 与标题`, lesson.id === id && lesson.title.length > 0);
}
console.log(`  共渲染 ${mathCount} 个公式`);

console.log("\n[8] 课程内容中的数值");
{
  const l23 = lessons[23];
  const flat = JSON.stringify(l23);
  check("第 23 课包含 E(X)=2.15 的完整展开式", flat.includes("0(0.10)+1(0.20)+2(0.30)+3(0.25)+4(0.15)") && flat.includes("2.15"));
  const l24 = JSON.stringify(lessons[24]);
  check("第 24 课包含 0.30 / 0.60 / 0.85", l24.includes("0.30") && l24.includes("0.60") && l24.includes("0.85"));
  const l25 = JSON.stringify(lessons[25]);
  check("第 25 课包含 0.0475", l25.includes("0.0475"));
  const l22 = lessons[22];
  const row = l22.data.tables[1].rows.map((r) => r[1]).slice(0, 5).join(",");
  check("第 22 课表 2 的天数与记录一致", row === R.countValues(R.FAULT_RECORD, 4).join(","));
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${checks} 项检查，失败 ${failures} 项`);
process.exit(failures === 0 ? 0 : 1);
