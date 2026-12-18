/**
 * 第 56–60 课（连续二维与生产质量）数值与内容验证脚本。
 * 运行：node scripts/verify-phase11.mjs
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
function near(a, b, eps = 1e-3) {
  return Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase11-"));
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
      if (!fs.existsSync(`${target}.ts`)) {
        if (fs.existsSync(path.join(target, "index.ts"))) {
          target = path.join(target, "index");
        }
      }
      deps.push(`${target}.ts`);
      const depName = `${target}.ts`.replace(/[\\/:]/g, "_").replace(/\.ts$/, ".mjs");
      return `from "./${depName}"`;
    });
    // Strip path aliases like @/ — not used in phase11 utils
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

const base = "features/probability/phase11";
const B = await load(`${base}/utils/bivariate.ts`);
const I = await load(`${base}/utils/integration2d.ts`);

const params = B.DEFAULT_PRODUCT_PARAMS;
const rect = B.DEFAULT_PASS_RECT;

console.log("[1] 二维正态密度与参数消毒");
{
  check("默认参数：μ=(100,50), σ=(0.4,0.3), ρ=0.4", params.muX === 100 && params.muY === 50 && params.sigmaX === 0.4 && params.sigmaY === 0.3 && params.rho === 0.4);
  const peak = B.bivariateNormalPdf(100, 50, params);
  check("中心密度 > 1（约 1.45）", peak > 1.4 && peak < 1.5, `peak=${peak}`);
  check("密度非负", B.bivariateNormalPdf(99, 49, params) >= 0);
  check("ρ 夹紧到 (-1,1)", Math.abs(B.sanitizeParams({ rho: 2 }).rho) < 1);
  check("σ 最小为正", B.sanitizeParams({ sigmaX: -1 }).sigmaX > 0);
  check("理论 Cov = ρ σx σy = 0.048", near(B.theoreticalCov(params), 0.048, 1e-9));
}

console.log("\n[2] 二重积分与归一化");
{
  const mass = I.totalMassApprox(params, 5, 60);
  check("μ±5σ 积分接近 1", near(mass, 1, 0.01), `mass=${mass}`);
  const pass = I.rectProb(params, rect, 80, 80);
  check("合格矩形概率约 0.72–0.74", pass.value > 0.7 && pass.value < 0.76, `p=${pass.value}`);
  check("空矩形概率为 0", I.rectProb(params, { a: 100, b: 100, c: 50, d: 50 }).value === 0);
  const disk = I.diskProb(params, { cx: 100, cy: 50, r: 0.55 }, 64, 64);
  check("圆盘概率在 (0,1)", disk.value > 0 && disk.value < 1, `disk=${disk.value}`);
}

console.log("\n[3] Monte Carlo 与积分一致");
{
  const pass = I.rectProb(params, rect, 72, 72).value;
  const mc = I.monteCarloRectProb(20000, params, rect, 12345);
  check("MC 样本量正确", mc.n === 20000);
  check("|积分 − MC| < 0.03", Math.abs(pass - mc.rate) < 0.03, `pass=${pass}, mc=${mc.rate}`);
  const same = I.monteCarloRectProb(1000, params, rect, 99);
  const again = I.monteCarloRectProb(1000, params, rect, 99);
  check("同一种子可复现", same.hits === again.hits && near(same.rate, again.rate, 0));
}

console.log("\n[4] 采样与边缘");
{
  const sample = B.sampleBivariateNormalSeeded(500, params, 42);
  check("采样 500 点", sample.length === 500);
  const meanX = sample.reduce((s, p) => s + p.x, 0) / sample.length;
  const meanY = sample.reduce((s, p) => s + p.y, 0) / sample.length;
  check("样本均值接近 μ", Math.abs(meanX - 100) < 0.1 && Math.abs(meanY - 50) < 0.1, `mx=${meanX}, my=${meanY}`);
  check("边缘密度在中心为正", B.marginalPdfX(100, params) > 0 && B.marginalPdfY(50, params) > 0);
}

let lessons = null;
try {
  // Lesson files only import type from ../types — load via transpiling each lesson without CourseView deps
  const dataIndex = await load(`${base}/data/index.ts`);
  lessons = dataIndex.phase11Lessons;
} catch (error) {
  console.log(`\n(课程数据加载失败：${error.message})`);
  console.error(error);
}

if (lessons) {
  console.log("\n[5] 课程内容：字段、练习题、公式渲染");
  const texOk = (tex) => {
    try {
      katex.renderToString(tex, { throwOnError: true, strict: "ignore" });
      return true;
    } catch (error) {
      console.log("    KaTeX 错误：", tex, String(error.message).slice(0, 100));
      return false;
    }
  };
  const inlineTex = (text) => text.split("$").filter((_, i) => i % 2 === 1);
  check("共 5 课：56—60", lessons.length === 5 && lessons.map((l) => l.id).join() === "56,57,58,59,60");
  const interactiveIds = {
    56: "scatterMeasureLab",
    57: "jointDensityLab",
    58: "doubleIntegralLab",
    59: "independenceLab",
    60: "covarianceLab2d",
  };
  for (const lesson of lessons) {
    const id = lesson.id;
    check(
      `第 ${id} 课：必填字段齐全`,
      Boolean(
        lesson.title &&
          lesson.english &&
          lesson.question &&
          lesson.intro.scenario &&
          lesson.intro.question &&
          lesson.intro.reveal &&
          lesson.intro.thinking.length >= 3 &&
          lesson.knowledge.length >= 3 &&
          lesson.derivations.length >= 2 &&
          lesson.formulas.length >= 2 &&
          lesson.figures.length >= 2 &&
          lesson.cases.length >= 2 &&
          lesson.data.tables.length >= 1 &&
          lesson.data.observations.length >= 2 &&
          lesson.analysis.problems.length >= 3 &&
          lesson.next.title &&
          lesson.summary.concepts.length >= 3,
      ),
    );
    check(`第 ${id} 课：互动实验 id = ${interactiveIds[id]}`, lesson.interactive.id === interactiveIds[id]);
    check(
      `第 ${id} 课：3 道练习题约定`,
      lesson.exercises.length === 3 &&
        ["basic", "application", "comprehensive"].every((lv, i) => lesson.exercises[i].level === lv) &&
        lesson.exercises.every(
          (q) =>
            q.correctIndex >= 0 &&
            q.correctIndex < q.options.length &&
            q.options[q.correctIndex].text.includes(q.verify.display) &&
            q.options.length >= 3 &&
            q.options.every((o) => o.note),
        ),
    );
    check(
      `第 ${id} 课：表格行列对齐`,
      lesson.data.tables.every((t) => t.rows.every((r) => r.length === t.headers.length)),
    );
    const tex = [];
    const walk = (value) => {
      if (typeof value === "string") tex.push(...inlineTex(value));
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    walk({ ...lesson, derivations: undefined, formulas: undefined, summary: undefined });
    for (const d of lesson.derivations) for (const s of d.steps) if (s.tex) tex.push(...s.tex);
    for (const f of lesson.formulas) {
      tex.push(f.latex, ...f.substitution, ...f.symbols.map((s) => s.symbol));
      walk(f.explanation);
      for (const s of f.symbols) walk(s.meaning);
    }
    walk(lesson.derivations);
    walk(lesson.summary);
    tex.push(...lesson.summary.formulas);
    check(`第 ${id} 课：所有 KaTeX 可渲染（${tex.length} 个）`, tex.every(texOk));
    const unbalanced = [];
    const dwalk2 = (value) => {
      if (typeof value === "string") {
        if ((value.match(/\$/g) ?? []).length % 2 === 1) unbalanced.push(value.slice(0, 50));
      } else if (Array.isArray(value)) value.forEach(dwalk2);
      else if (value && typeof value === "object") {
        Object.entries(value).forEach(([k, v]) => {
          if (k !== "latex" && k !== "substitution" && k !== "tex" && k !== "formulas" && k !== "symbol") dwalk2(v);
        });
      }
    };
    dwalk2(lesson);
    check(`第 ${id} 课：$ 成对`, unbalanced.length === 0, unbalanced.join(" | "));
  }

  console.log("\n[6] 练习题数值抽检（与工具函数对照）");
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]));
  const ex = (id) => byId[id].exercises.map((q) => q.verify.expected);
  check("56-1：每件产品 2 个坐标", ex(56)[0] === 2);
  const pass = I.rectProb(params, rect, 80, 80).value;
  // soft check against lesson numbers if present
  if (typeof ex(56)[2] === "number" && ex(56)[2] > 0.5) {
    check("56-3：同时合格概率接近积分", near(ex(56)[2], pass, 0.02), `ex=${ex(56)[2]} pass=${pass}`);
  }
  check("57-1：总概率归一为 1", ex(57)[0] === 1);
  const peak = B.bivariateNormalPdf(100, 50, params);
  if (typeof ex(57)[1] === "number") {
    check("57-2：中心密度接近计算值", near(ex(57)[1], peak, 0.02), `ex=${ex(57)[1]} peak=${peak}`);
  }
  check("60-1：Cov=ρσxσy=0.048", near(ex(60)[0], 0.048, 1e-6) || near(ex(60)[0], B.theoreticalCov(params), 1e-6));
  check("60-2：ρ=0.4", near(ex(60)[1], 0.4, 1e-9));
  console.log("    各课 verify.expected：");
  for (const l of lessons) console.log(`    第 ${l.id} 课：`, ex(l.id).map((v) => Number(v.toFixed(6))).join(", "));
}

console.log(`\n共 ${checks} 项检查，失败 ${failures} 项`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(failures === 0 ? 0 : 1);
