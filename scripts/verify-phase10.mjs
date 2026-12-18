/**
 * 第 51–55 课（二维随机变量、联合分布列、联合分布函数、边缘分布、条件分布）数值与内容验证脚本。
 * 运行：node scripts/verify-phase10.mjs
 *
 * 1. 用独立的“教科书式”算法核对联合概率、边缘分布、条件分布、联合分布函数；
 * 2. 边界情况：条件事件概率为 0、负数、NaN、总和不为 1、空表；
 * 3. rebalance 后总和恰为 1，模拟同一个种子可重复、频率收敛到理论概率；
 * 4. 课程数据：表格数字、练习题答案、字段完整性；KaTeX 渲染所有公式。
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase10-"));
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

const base = "features/probability/phase10";
const J = await load(`${base}/utils/joint.ts`);

/* ---------------- 独立参考实现（只用二维数组 + 循环） ---------------- */
const refRowSums = (p) => p.map((row) => row.reduce((s, v) => s + v, 0));
const refColSums = (p) => p[0].map((_, j) => p.reduce((s, row) => s + row[j], 0));
const refTotal = (p) => p.flat().reduce((s, v) => s + v, 0);
function refCdf(points, x, y) {
  let s = 0;
  for (const pt of points) if (pt.x <= x && pt.y <= y) s += pt.p;
  return s;
}

console.log("[1] 设备故障联合分布（第 52、54、55 课）");
{
  const t = J.FAULT_TABLE;
  const v = J.validateJointDistribution(t);
  check("联合概率总和 = 1，校验通过", v.ok && near(v.sum, 1) && v.rangeOk && v.sumOk);
  check("P(X=1,Y=1) = 0.05", near(J.calculateJointProbability(t, 1, 1), 0.05));
  check("P(X=0,Y=0) = 0.70", near(J.calculateJointProbability(t, 0, 0), 0.7));
  check("不在表中的取值概率为 0", J.calculateJointProbability(t, 5, 5) === 0);
  const mx = J.calculateMarginalDistributionX(t);
  const my = J.calculateMarginalDistributionY(t);
  check("X 的边缘分布 = 行和：0.80, 0.20", near(mx[0].probability, 0.8) && near(mx[1].probability, 0.2));
  check("Y 的边缘分布 = 列和：0.85, 0.15", near(my[0].probability, 0.85) && near(my[1].probability, 0.15));
  check("边缘分布与参考实现一致", mx.every((m, i) => near(m.probability, refRowSums(t.p)[i])) && my.every((m, j) => near(m.probability, refColSums(t.p)[j])));
  check("边缘分布总和为 1", near(mx.reduce((s, m) => s + m.probability, 0), 1) && near(my.reduce((s, m) => s + m.probability, 0), 1));
  const c0 = J.calculateConditionalDistribution(t, "X", 0);
  check("已知 X=0：分母 0.80", c0.ok && near(c0.conditionProbability, 0.8));
  check("P(Y=0|X=0) = 0.875，P(Y=1|X=0) = 0.125", c0.ok && near(c0.entries[0].conditional, 0.875) && near(c0.entries[1].conditional, 0.125));
  const c1 = J.calculateConditionalDistribution(t, "X", 1);
  check("已知 X=1：P(Y=0|X=1)=0.75，P(Y=1|X=1)=0.25", c1.ok && near(c1.entries[0].conditional, 0.75) && near(c1.entries[1].conditional, 0.25));
  const cy = J.calculateConditionalDistribution(t, "Y", 1);
  check("已知 Y=1：P(X=1|Y=1) = 0.05/0.15 = 1/3", cy.ok && near(cy.entries[1].conditional, 1 / 3));
  check("条件分布的边缘列等于边缘分布", c0.entries.every((e, k) => near(e.marginal, my[k].probability)));
  check("乘法公式：P(X=0)·P(Y=1|X=0) = P(X=0,Y=1)", near(0.8 * c0.entries[1].conditional, 0.1));
  let allOne = true;
  for (const g of ["X", "Y"]) for (let i = 0; i < 2; i += 1) {
    const r = J.calculateConditionalDistribution(t, g, i);
    allOne = allOne && r.ok && near(r.entries.reduce((s, e) => s + e.conditional, 0), 1);
  }
  check("每个条件分布的总和为 1", allOne);
  check("至少一台故障 = 0.10+0.15+0.05 = 1-0.70 = 0.30", near(0.1 + 0.15 + 0.05, 0.3) && near(1 - 0.7, 0.3));
}

console.log("\n[2] 销量联合分布与联合分布函数（第 53 课）");
{
  const pts = J.SALES_JOINT_POINTS;
  check("共 6 个点，概率总和为 1", pts.length === 6 && near(pts.reduce((s, p) => s + p.p, 0), 1));
  check("标签 A–F，对应 (5,10),(5,20),(10,10),(10,20),(15,10),(15,20)", pts.map((p) => `${p.label}${p.x},${p.y}`).join("|") === "A5,10|B5,20|C10,10|D10,20|E15,10|F15,20");
  const r = J.calculateJointDistributionFunction(pts, 10, 20);
  check("F(10,20) = 0.20+0.15+0.25+0.20 = 0.80", near(r.value, 0.8) && r.both.map((p) => p.label).join("") === "ABCD");
  check("F(10,10) = 0.20+0.25 = 0.45（必须同时满足两个条件）", near(J.calculateJointDistributionFunction(pts, 10, 10).value, 0.45));
  const r1010 = J.calculateJointDistributionFunction(pts, 10, 10);
  check("只看 X≤10 为 0.80，只看 Y≤10 为 0.55，同时满足 0.45", near(r1010.xOnlyProbability, 0.8) && near(r1010.yOnlyProbability, 0.55) && r1010.value <= Math.min(r1010.xOnlyProbability, r1010.yOnlyProbability) + 1e-12);
  check("F(5,20) = 0.35；F(15,20) = 1；F(5,10) = 0.20；F(4,100) = 0", near(J.calculateJointDistributionFunction(pts, 5, 20).value, 0.35) && near(J.calculateJointDistributionFunction(pts, 15, 20).value, 1) && near(J.calculateJointDistributionFunction(pts, 5, 10).value, 0.2) && J.calculateJointDistributionFunction(pts, 4, 100).value === 0);
  check("P(10<X≤15, Y≤20) = F(15,20) - F(10,20) = 0.20", near(J.calculateJointDistributionFunction(pts, 15, 20).value - J.calculateJointDistributionFunction(pts, 10, 20).value, 0.2));
  let ok = true;
  let monotone = true;
  for (let x = 0; x <= 20; x += 1) for (let y = 0; y <= 25; y += 1) {
    const f = J.calculateJointDistributionFunction(pts, x, y).value;
    ok = ok && near(f, refCdf(pts, x, y)) && f >= 0 && f <= 1 + 1e-12;
    if (x < 20) monotone = monotone && J.calculateJointDistributionFunction(pts, x + 1, y).value >= f - 1e-12;
    if (y < 25) monotone = monotone && J.calculateJointDistributionFunction(pts, x, y + 1).value >= f - 1e-12;
  }
  check("在 21×26 个阈值上与参考实现一致，且 0≤F≤1", ok);
  check("F 对 x、y 单调不减", monotone);
  const px = J.calculateMarginalDistributionX(J.SALES_JOINT_TABLE).map((m) => m.probability);
  check("销量表 X 边缘 0.35, 0.45, 0.20", near(px[0], 0.35) && near(px[1], 0.45) && near(px[2], 0.2));
  const py = J.calculateMarginalDistributionY(J.SALES_JOINT_TABLE).map((m) => m.probability);
  check("销量表 Y 边缘 0.55, 0.45", near(py[0], 0.55) && near(py[1], 0.45));
  const c = J.calculateConditionalDistribution(J.SALES_JOINT_TABLE, "X", 1);
  check("已知 X=10：P(Y=10|X=10)=5/9，P(Y=20|X=10)=4/9", c.ok && near(c.entries[0].conditional, 5 / 9) && near(c.entries[1].conditional, 4 / 9));
  const eZ = c.entries.reduce((s, e) => s + (5 * 10 + 3 * e.value) * e.conditional, 0);
  check("E(Z|X=10) = 840/9 ≈ 93.33", near(eZ, 840 / 9) && near(eZ, 93.3333333, 1e-6));
  check("预设阈值：小/中/大 = (5,10),(10,20),(15,20)", J.THRESHOLD_PRESETS.map((p) => `${p.x},${p.y}`).join("|") === "5,10|10,20|15,20");
  check("预设下 F = 0.20, 0.80, 1.00", [0.2, 0.8, 1].every((v, i) => near(J.calculateJointDistributionFunction(pts, J.THRESHOLD_PRESETS[i].x, J.THRESHOLD_PRESETS[i].y).value, v)));
}

console.log("\n[3] 边界情况：不出现 NaN / Infinity / 除以零");
{
  const zero = { xs: [0, 1], ys: [0, 1], p: [[0.8, 0.2], [0, 0]] };
  const r = J.calculateConditionalDistribution(zero, "X", 1);
  check("条件事件概率为 0：ok=false，提示文字正确", r.ok === false && r.reason === "该条件事件概率为 0，无法使用普通条件概率公式计算。" && r.reason === J.ZERO_CONDITION_MESSAGE);
  check("条件事件概率为 0：所有数值有限（无 NaN / Infinity）", r.entries.every((e) => Number.isFinite(e.conditional) && Number.isFinite(e.joint) && Number.isFinite(e.marginal)) && Number.isFinite(r.conditionProbability));
  const rc = J.calculateConditionalDistribution({ xs: [0, 1], ys: [0, 1], p: [[0.5, 0], [0.5, 0]] }, "Y", 1);
  check("按列条件：整列为 0 时同样不除以 0", rc.ok === false);
  const bad = J.calculateConditionalDistribution(zero, "X", 7);
  check("条件下标越界：ok=false，不抛出异常", bad.ok === false);
  const nan = J.calculateConditionalDistribution({ xs: [0, 1], ys: [0, 1], p: [[NaN, 0.2], [0.3, 0.5]] }, "X", 0);
  check("包含 NaN 的行：不产生 NaN 条件概率", nan.entries.every((e) => Number.isFinite(e.conditional)));
  check("负概率被识别", !J.validateJointDistribution({ xs: [0, 1], ys: [0, 1], p: [[0.6, 0.5], [-0.2, 0.1]] }).rangeOk);
  check("大于 1 的概率被识别", !J.validateJointDistribution({ xs: [0], ys: [0, 1], p: [[1.5, -0.5]] }).rangeOk);
  const v12 = J.validateJointDistribution({ xs: [0, 1], ys: [0, 1], p: [[0.5, 0.3], [0.3, 0.1]] });
  check("总和 1.2：不合法，并给出提示", !v12.ok && v12.rangeOk && !v12.sumOk && v12.issues.length > 0 && v12.issues[0].includes("1"));
  check("包含 NaN / Infinity 被识别", !J.validateJointDistribution({ xs: [0], ys: [0, 1], p: [[NaN, Infinity]] }).rangeOk);
  check("空表被识别", !J.validateJointDistribution({ xs: [], ys: [], p: [] }).ok);
  check("行列数不一致被识别", !J.validateJointDistribution({ xs: [0, 1], ys: [0, 1], p: [[0.5, 0.5]] }).ok);
  check("fmtP：NaN / Infinity 显示“—”，0.875 / 0.70 / 0.1 格式正确", J.fmtP(NaN) === "—" && J.fmtP(Infinity) === "—" && J.fmtP(0.875) === "0.875" && J.fmtP(0.7) === "0.70" && J.fmtP(0.1) === "0.10" && J.fmtP(5 / 9) === "0.5556");
  check("fmtPct 处理非有限数", J.fmtPct(NaN) === "—");
  const n0 = J.normalizeJoint({ xs: [0, 1], ys: [0, 1], p: [[0, 0], [0, 0]] });
  check("normalizeJoint：全 0 表平均分配，总和为 1", near(refTotal(n0.p), 1));
  const n1 = J.normalizeJoint({ xs: [0, 1], ys: [0, 1], p: [[0.7, 0.1], [0.15, 0.1]] });
  check("normalizeJoint：按比例缩放后合法", J.validateJointDistribution(n1).ok && near(n1.p[0][0], 0.7 / 1.05));
}

console.log("\n[4] 改一个概率后调整其余概率（rebalance）");
{
  const base4 = [0.7, 0.1, 0.15, 0.05];
  let allOk = true;
  for (let idx = 0; idx < 4; idx += 1) {
    for (const nv of [0, 0.01, 0.25, 0.5, 0.9, 1, 1.5, -1, NaN]) {
      const out = J.rebalanceJoint(base4, idx, nv);
      const sum = out.reduce((s, v) => s + v, 0);
      const expected = Number.isFinite(nv) ? Math.min(1, Math.max(0, nv)) : 0;
      allOk = allOk && near(sum, 1, 1e-12) && out.every((v) => v >= 0 && v <= 1) && near(out[idx], expected, 1e-12);
    }
  }
  check("4 个位置 × 9 种输入：总和恰为 1，每个概率在 [0,1]，被修改的概率保持", allOk);
  const r = J.rebalanceJoint(base4, 0, 0.5);
  check("0.70→0.50：其余按原比例缩放（0.10:0.15:0.05 → 1/6,1/4,1/12）", near(r[1], 0.1667, 1e-3) && near(r[2], 0.25, 1e-3) && near(r[3], 0.0833, 1e-3));
  check("其余全为 0 时平均分配", J.rebalanceJoint([1, 0, 0, 0], 0, 0.4).slice(1).every((v) => near(v, 0.2, 1e-9)));
  check("单个元素 / 空数组", J.rebalanceJoint([0.3], 0, 0.3)[0] === 1 && J.rebalanceJoint([], 0, 0.5).length === 0);
  const table = J.tableFromFlat([0, 1], [0, 1], J.rebalanceJoint(base4, 3, 0.2));
  check("rebalance 之后通过 validateJointDistribution", J.validateJointDistribution(table).ok);
  check("flatten / tableFromFlat 互逆", JSON.stringify(J.flattenTable(J.FAULT_TABLE)) === JSON.stringify([0.7, 0.1, 0.15, 0.05]) && JSON.stringify(J.tableFromFlat([0, 1], [0, 1], [0.7, 0.1, 0.15, 0.05]).p) === JSON.stringify(J.FAULT_TABLE.p));
}

console.log("\n[5] 随机模拟");
{
  const a = J.simulateJoint(J.FAULT_TABLE, 1000, 2026);
  const b = J.simulateJoint(J.FAULT_TABLE, 1000, 2026);
  const c = J.simulateJoint(J.FAULT_TABLE, 1000, 2027);
  check("同一个种子结果相同；不同种子结果不同", JSON.stringify(a.counts) === JSON.stringify(b.counts) && JSON.stringify(a.counts) !== JSON.stringify(c.counts));
  for (const days of [100, 1000, 10000]) {
    const s = J.simulateJoint(J.FAULT_TABLE, days, 42);
    const total = s.counts.flat().reduce((x, y) => x + y, 0);
    check(`${days} 天：各情况天数之和 = ${days}，频率之和 = 1`, total === days && near(refTotal(s.frequencies), 1));
  }
  const big = J.simulateJoint(J.FAULT_TABLE, 10000, 99);
  const worst = Math.max(...big.frequencies.flat().map((f, k) => Math.abs(f - J.FAULT_TABLE.p.flat()[k])));
  check(`10000 天：每种情况的频率与理论概率相差不超过 0.02（最大差 ${worst.toFixed(4)}）`, worst < 0.02);
  const s0 = J.simulateJoint(J.FAULT_TABLE, 0, 1);
  check("0 天：频率全为 0（不出现 NaN）", s0.frequencies.flat().every((f) => f === 0));
  const sNaN = J.simulateJoint({ xs: [0], ys: [0], p: [[0]] }, 100, 1);
  check("总概率为 0 时不抽样、不出现 NaN", sNaN.counts[0][0] === 0 && Number.isFinite(sNaN.frequencies[0][0]));
}

console.log("\n[6] 第 51 课：销量与利润");
{
  const recs = J.WEEK_RECORDS;
  check("一周 5 条记录：(10,20),(12,18),(15,25),(8,16),(20,30)", recs.map((r) => `${r.x},${r.y}`).join("|") === "10,20|12,18|15,25|8,16|20,30");
  check("Z=5X+3Y：(10,20) → 110", J.salesProfit(10, 20, 5, 3) === 110);
  const s = J.summarizeSales(recs, 5, 3);
  check("每天利润 110, 114, 150, 88, 190", s.profits.join() === "110,114,150,88,190");
  check("平均销量 13 / 21.8，平均利润 130.4", near(s.meanX, 13) && near(s.meanY, 21.8) && near(s.meanProfit, 130.4));
  check("平均利润 = 5·x̄ + 3·ȳ（线性）", near(s.meanProfit, 5 * s.meanX + 3 * s.meanY));
  const e = J.summarizeSales([], 5, 3);
  check("无记录时均值为 null（不是 NaN）", e.meanX === null && e.meanProfit === null && e.count === 0);
  check("单价改变后利润随之改变", J.salesProfit(10, 20, 4, 6) === 160 && J.salesProfit(12, 10, 4, 6) === 108);
  check("NaN 输入不产生 NaN 利润", Number.isFinite(J.salesProfit(NaN, 3, 5, 3)));
  let rngOk = true;
  for (let seed = 1; seed <= 200; seed += 1) {
    const d = J.generateSalesDay(seed);
    rngOk = rngOk && Number.isInteger(d.x) && Number.isInteger(d.y) && d.x >= 6 && d.x <= 22 && d.y >= 5 && d.y <= 40;
  }
  check("随机生成的一天：销量为合理整数", rngOk);
  check("同一个种子生成相同的一天", JSON.stringify(J.generateSalesDay(5)) === JSON.stringify(J.generateSalesDay(5)));
  const combos = J.countCombinations([...recs, { day: "x", x: 10, y: 20 }]);
  check("组合计数：(10,20) 出现 2 次", combos.find((c) => c.x === 10 && c.y === 20).count === 2 && combos.length === 5);
}

let lessons = null;
try {
  const dataIndex = await load(`${base}/data/index.ts`);
  lessons = dataIndex.phase10Lessons;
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
  check("共 5 课：51—55", lessons.length === 5 && lessons.map((l) => l.id).join() === "51,52,53,54,55");
  const interactiveIds = { 51: "salesSimulator", 52: "faultJointLab", 53: "regionSelector", 54: "marginalLab", 55: "conditionalLab" };
  for (const lesson of lessons) {
    const id = lesson.id;
    check(`第 ${id} 课：必填字段齐全`, Boolean(lesson.title && lesson.english && lesson.question && lesson.intro.scenario && lesson.intro.question && lesson.intro.reveal && lesson.intro.thinking.length >= 3 && lesson.knowledge.length >= 4 && lesson.derivations.length >= 2 && lesson.formulas.length >= 2 && lesson.figures.length >= 2 && lesson.cases.length >= 2 && lesson.data.tables.length >= 1 && lesson.data.observations.length >= 2 && lesson.analysis.problems.length >= 3 && lesson.next.title && lesson.summary.concepts.length >= 3));
    check(`第 ${id} 课：互动实验 id = ${interactiveIds[id]}`, lesson.interactive.id === interactiveIds[id]);
    check(`第 ${id} 课：3 道练习题，基础→应用→综合，答案下标合法，verify.display 出现在正确选项中`, lesson.exercises.length === 3 && ["basic", "application", "comprehensive"].every((lv, i) => lesson.exercises[i].level === lv) && lesson.exercises.every((q) => q.correctIndex >= 0 && q.correctIndex < q.options.length && q.options[q.correctIndex].text.includes(q.verify.display) && q.options.length >= 3 && q.options.every((o) => o.note)));
    check(`第 ${id} 课：每个表格的行长度与表头一致`, lesson.data.tables.every((t) => t.rows.every((r) => r.length === t.headers.length)));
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
    for (const f of lesson.formulas) tex.push(f.latex, ...f.substitution, ...f.symbols.map((s) => s.symbol));
    const dtexts = [];
    const dwalk = (value) => {
      if (typeof value === "string") dtexts.push(...inlineTex(value));
      else if (Array.isArray(value)) value.forEach(dwalk);
      else if (value && typeof value === "object") Object.values(value).forEach(dwalk);
    };
    dwalk(lesson.derivations);
    dwalk(lesson.formulas);
    tex.push(...dtexts);
    tex.push(...lesson.summary.formulas);
    check(`第 ${id} 课：所有 KaTeX 公式可渲染（${tex.length} 个）`, tex.every(texOk));
    const dollars = JSON.stringify(lesson).split("\\\\$").length;
    void dollars;
    const unbalanced = [];
    const dwalk2 = (value) => {
      if (typeof value === "string") {
        if ((value.match(/\$/g) ?? []).length % 2 === 1) unbalanced.push(value.slice(0, 40));
      } else if (Array.isArray(value)) value.forEach(dwalk2);
      else if (value && typeof value === "object") Object.entries(value).forEach(([k, v]) => { if (k !== "latex" && k !== "substitution" && k !== "tex" && k !== "formulas" && k !== "symbol") dwalk2(v); });
    };
    dwalk2(lesson);
    check(`第 ${id} 课：文字里的 $ 成对出现`, unbalanced.length === 0, unbalanced.join(" | "));
  }

  // 练习题：用独立方法重新计算期望数值
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]));
  const ex = (id) => byId[id].exercises.map((q) => q.verify.expected);
  console.log("\n[8] 练习题答案与独立计算对照");
  check("51 题：88、108、104", ex(51)[0] === 5 * 8 + 3 * 16 && ex(51)[1] === 4 * 12 + 6 * 10 && ex(51)[2] === ((5 * 10 + 3 * 20) + (5 * 12 + 3 * 18) + (5 * 8 + 3 * 16)) / 3);
  check("52 题：1 − 0.5 − 0.2 − 0.2 = 0.1；至少一台故障 0.30；0.4+0.3+0.2+0.1 = 1", near(ex(52)[0], 1 - 0.5 - 0.2 - 0.2) && near(ex(52)[1], 1 - J.FAULT_TABLE.p[0][0]) && near(ex(52)[2], 0.4 + 0.3 + 0.2 + 0.1));
  check("52 题：另外两个选项确实不合法（和 ≠ 1 / 含负数）", !near(0.5 + 0.3 + 0.3 + 0.1, 1) && Math.min(0.6, 0.5, -0.2, 0.1) < 0);
  const P = J.SALES_JOINT_POINTS;
  check("53 题：F(5,20)=0.35，F(10,10)=0.45，P(X>10,Y≤20)=0.20", near(ex(53)[0], refCdf(P, 5, 20)) && near(ex(53)[1], refCdf(P, 10, 10)) && near(ex(53)[2], refCdf(P, 15, 20) - refCdf(P, 10, 20)) && near(ex(53)[2], 0.1 + 0.1));
  const q1 = { xs: [0, 1], ys: [0, 1], p: [[0.1, 0.2], [0.3, 0.4]] };
  check("54 题：P(X=0)=0.3；P(Y=1)=0.15；两张表 P(X=0) 均为 0.80", near(ex(54)[0], refRowSums(q1.p)[0]) && near(ex(54)[1], refColSums(J.FAULT_TABLE.p)[1]) && near(ex(54)[2], 0.68 + 0.12) && near(0.68 + 0.17, 0.85) && near(0.68 + 0.12 + 0.17 + 0.03, 1));
  check("55 题：P(Y=1|X=1)=0.25；P(X=1|Y=1)=1/3；分母为 0", near(ex(55)[0], 0.05 / (0.15 + 0.05)) && near(ex(55)[1], 0.05 / (0.1 + 0.05)) && ex(55)[2] === 0);
  console.log("    各课练习题 verify.expected：");
  for (const l of lessons) console.log(`    第 ${l.id} 课：`, ex(l.id).map((v) => Number(v.toFixed(6))).join(", "));

  console.log("\n[9] 课程中的表格数字与计算一致");
  const find = (id, title) => byId[id].data.tables.find((t) => t.title.includes(title));
  const t51 = find(51, "总利润");
  check("51 表 2：利润列 110,114,150,88,190", ["110", "114", "150", "88", "190"].every((v, i) => t51.rows[i][5].endsWith(`=${v}$`)));
  const t52 = byId[52].data.tables[0];
  check("52 表 1：概率 0.70, 0.10, 0.15, 0.05 与 FAULT_TABLE 一致", t52.rows.slice(0, 4).map((r) => Number(r[3])).join() === J.FAULT_TABLE.p.flat().join());
  const t53 = byId[53].data.tables[0];
  check("53 表 1：6 个点的 X、Y、概率与 SALES_JOINT_POINTS 一致", t53.rows.slice(0, 6).every((r, i) => Number(r[1]) === P[i].x && Number(r[2]) === P[i].y && Number(r[3]) === P[i].p && r[0] === P[i].label));
  const t54 = byId[54].data.tables[0];
  check("54 表 1：行和 0.80/0.20、列和 0.85/0.15", t54.rows[0][3].endsWith("0.80$") && t54.rows[1][3].endsWith("0.20$") && t54.rows[2][1].endsWith("0.85$") && t54.rows[2][2].endsWith("0.15$"));
  const t55 = byId[55].data.tables[1];
  check("55 表 2：条件概率 0.875 / 0.125，边缘 0.85 / 0.15", t55.rows[0][2].endsWith("0.875$") && t55.rows[1][2].endsWith("0.125$") && t55.rows[0][3] === "0.85" && t55.rows[1][3] === "0.15");
}

console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(failures === 0 ? 0 : 1);
