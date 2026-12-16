/**
 * 第 11–15 课数值与内容验证脚本。
 * 运行：node scripts/verify-phase02.mjs
 *
 * 1. 用穷举（暴力枚举）独立验证所有排列组合数值；
 * 2. 校验 counting.ts 的函数与穷举结果一致；
 * 3. 校验每节课的练习题结构、答案与数值；
 * 4. 用 KaTeX 渲染所有公式，确认没有语法错误。
 */
import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import ts from "typescript";
import katex from "katex";

let failures = 0;
function check(name, condition, detail = "") {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

// ---------- 把 TS 转成临时 mjs 以便直接 import ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "verify-phase02-"));
function load(relPath, outName) {
  const source = fs.readFileSync(relPath, "utf8");
  const out = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const outPath = path.join(tmp, outName);
  fs.writeFileSync(outPath, out);
  return import(pathToFileURL(outPath).href);
}

const base = "features/probability/phase02";
const counting = await load(`${base}/utils/counting.ts`, "counting.mjs");
const lessonModules = {};
for (const id of [11, 12, 13, 14, 15]) {
  const mod = await load(`${base}/data/lesson${id}.ts`, `lesson${id}.mjs`);
  lessonModules[id] = mod[`lesson${id}`];
}

// ---------- 穷举实现（与公式无关） ----------
function bfPermutations(n, r) {
  // 统计从 n 个不同元素中取 r 个排成一列的方式数
  let count = 0;
  const used = new Array(n).fill(false);
  (function walk(depth) {
    if (depth === r) {
      count += 1;
      return;
    }
    for (let i = 0; i < n; i += 1) {
      if (!used[i]) {
        used[i] = true;
        walk(depth + 1);
        used[i] = false;
      }
    }
  })(0);
  return count;
}
function bfCombinations(n, r) {
  let count = 0;
  (function walk(start, picked) {
    if (picked === r) {
      count += 1;
      return;
    }
    for (let i = start; i < n; i += 1) {
      walk(i + 1, picked + 1);
    }
  })(0, 0);
  return count;
}
function bfPow(n, r) {
  let count = 0;
  (function walk(depth) {
    if (depth === r) {
      count += 1;
      return;
    }
    for (let i = 0; i < n; i += 1) {
      walk(depth + 1);
    }
  })(0);
  return count;
}
function bfCombRep(n, r, maxEach = Infinity) {
  // 每种选项取 c_i 个（0..），总和为 r
  let count = 0;
  (function walk(index, left) {
    if (index === n - 1) {
      if (left <= maxEach) {
        count += 1;
      }
      return;
    }
    for (let c = 0; c <= Math.min(left, maxEach); c += 1) {
      walk(index + 1, left - c);
    }
  })(0, r);
  return count;
}
function bfFactorial(n) {
  return n <= 1 ? 1 : bfPermutations(n, n);
}

// ---------- 1. counting.ts 与穷举对比 ----------
console.log("\n[1] counting.ts 与穷举对比");
let allMatch = true;
for (let n = 1; n <= 8; n += 1) {
  for (let r = 1; r <= n; r += 1) {
    if (counting.permutation(n, r) !== bfPermutations(n, r)) allMatch = false;
    if (counting.combination(n, r) !== bfCombinations(n, r)) allMatch = false;
  }
  for (let r = 1; r <= 5; r += 1) {
    if (counting.permutationWithRepetition(n, r) !== bfPow(n, r)) allMatch = false;
    if (counting.combinationWithRepetition(n, r) !== bfCombRep(n, r)) allMatch = false;
  }
}
check("A(n,r) C(n,r) n^r C(n+r-1,r) 与穷举一致 (n≤8)", allMatch);
for (let n = 0; n <= 8; n += 1) {
  check(`${n}! 正确`, counting.factorial(n) === bfFactorial(n));
}
check("0! = 1", counting.factorial(0) === 1);
check("A(n,r) 与 n!/(n-r)! 一致", counting.permutation(7, 3) === counting.factorial(7) / counting.factorial(4));
check("C(n,r)=C(n,n-r)", counting.combination(9, 3) === counting.combination(9, 6));
check("A(n,r)=C(n,r)*r!", counting.permutation(9, 4) === counting.combination(9, 4) * counting.factorial(4));
check("r>n 时 A 与 C 为 0", counting.permutation(3, 5) === 0 && counting.combination(3, 5) === 0);

// ---------- 2. 课程中出现的关键数值 ----------
console.log("\n[2] 课程关键数值");
const facts = [
  ["第11课 3+2+4=9", 3 + 2 + 4, 9],
  ["第11课 3+2=5", 3 + 2, 5],
  ["第11课 热饮5+咖啡4-重叠2=7", 5 + 4 - 2, 7],
  ["第12课 3×2×2=12", 3 * 2 * 2, 12],
  ["第12课 3×2=6", 3 * 2, 6],
  ["第12课 4位数字密码 10^4", bfPow(10, 4), 10000],
  ["第12课 3×4×2=24", 3 * 4 * 2, 24],
  ["第12课 3×2×4=24", 3 * 2 * 4, 24],
  ["第12课 加鞋后 3×2×3=18", 3 * 2 * 3, 18],
  ["第13课 A(4,3)=24", bfPermutations(4, 3), 24],
  ["第13课 3! = 6", bfPermutations(3, 3), 6],
  ["第13课 A(5,3)=60", bfPermutations(5, 3), 60],
  ["第13课 A(6,2)=30", bfPermutations(6, 2), 30],
  ["第13课 A(8,3)=336", bfPermutations(8, 3), 336],
  ["第13课 A(5,2)=20", bfPermutations(5, 2), 20],
  ["第13课 甲固定经理 A(3,2)=6", bfPermutations(3, 2), 6],
  ["第13课 4人选3人组合 C(4,3)=4", bfCombinations(4, 3), 4],
  ["第14课 C(5,3)=10", bfCombinations(5, 3), 10],
  ["第14课 A(5,3)=60", bfPermutations(5, 3), 60],
  ["第14课 6+3+1=10", 6 + 3 + 1, 10],
  ["第14课 C(20,3)=1140", bfCombinations(20, 3), 1140],
  ["第14课 C(8,4)=70", bfCombinations(8, 4), 70],
  ["第14课 C(6,2)=15", bfCombinations(6, 2), 15],
  ["第14课 C(12,3)=220", bfCombinations(12, 3), 220],
  ["第14课 C(7,4)=35", bfCombinations(7, 4), 35],
  ["第14课 A(7,4)=840", bfPermutations(7, 4), 840],
  ["第14课 C(4,2)=6", bfCombinations(4, 2), 6],
  ["第14课 C(10,3)=120", bfCombinations(10, 3), 120],
  ["第15课 4^3=64", bfPow(4, 3), 64],
  ["第15课 A(4,3)=24", bfPermutations(4, 3), 24],
  ["第15课 64-24=40", 64 - 24, 40],
  ["第15课 C(4,3)=4", bfCombinations(4, 3), 4],
  ["第15课 重复组合 4种取3 = 20", bfCombRep(4, 3), 20],
  ["第15课 4+12+4=20", 4 + 4 * 3 + bfCombinations(4, 3), 20],
  ["第15课 C(6,3)=20", bfCombinations(6, 3), 20],
  ["第15课 10^4-5040=4960", 10000 - 5040, 4960],
  ["第15课 不重复4位 10×9×8×7=5040", bfPermutations(10, 4), 5040],
  ["第15课 首位非0 9×10^3=9000", 9 * bfPow(10, 3), 9000],
  ["第15课 10^6", bfPow(10, 6), 1000000],
  ["第15课 A(10,6)=151200", bfPermutations(10, 6), 151200],
  ["第15课 4^5=1024", bfPow(4, 5), 1024],
  ["第15课 重复组合 3种取10 = 66", bfCombRep(3, 10), 66],
  ["第15课 重复组合 3种取5 = 21", bfCombRep(3, 5), 21],
  ["第15课 3^5=243", bfPow(3, 5), 243],
  ["第15课 每种最多2杯 (组合) =16", bfCombRep(4, 3, 2), 16],
  ["第15课 每种最多2杯 (排列) 64-4=60", bfPow(4, 3) - 4, 60],
  ["第15课 C(5,3)=10", bfCombinations(5, 3), 10],
];
for (const [name, actual, expected] of facts) {
  check(name, actual === expected, `got ${actual}, expected ${expected}`);
}
// 每种最多 2 杯 的有序点法：直接穷举 64 个序列并过滤
{
  let ordered = 0;
  for (let a = 0; a < 4; a += 1)
    for (let b = 0; b < 4; b += 1)
      for (let c = 0; c < 4; c += 1) {
        if (!(a === b && b === c)) ordered += 1;
      }
  check("第15课 有序且每种≤2杯 =60（穷举序列）", ordered === 60);
}
// 重复组合 4 种取 3 的分类：4 + 12 + 4
{
  const types = new Set();
  for (let a = 0; a < 4; a += 1)
    for (let b = 0; b < 4; b += 1)
      for (let c = 0; c < 4; c += 1) types.add([a, b, c].sort().join(""));
  check("第15课 从 64 个序列去重得到 20 种杯数分配", types.size === 20);
}
// 5 人选 3 人，每组 6 种排法
{
  const seen = new Set();
  for (let a = 0; a < 5; a += 1)
    for (let b = 0; b < 5; b += 1)
      for (let c = 0; c < 5; c += 1) {
        if (a !== b && b !== c && a !== c) seen.add([a, b, c].sort().join(""));
      }
  check("第14课 由 60 个排列去重得到 10 个组合", seen.size === 10);
}

// ---------- 3. 练习题结构与答案 ----------
console.log("\n[3] 练习题结构与答案");
const customChecks = {
  "l11-q5": () => {
    const hot = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
    const cold = new Set(["h1", "h2", "c3", "c4", "c5", "c6", "c7"]);
    return new Set([...hot, ...cold]).size;
  },
  "l12-q5": () => {
    let count = 0;
    for (let dessert = 0; dessert < 3 + 2; dessert += 1)
      for (let drink = 0; drink < 3 + 2 + 4; drink += 1) count += 1;
    return count;
  },
  "l15-q5": () => bfCombRep(4, 3, 2),
};
const levelCount = { basic: 0, application: 0, comprehensive: 0 };

for (const id of [11, 12, 13, 14, 15]) {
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
  check("有对比表且列数一致", lesson.comparison.rows.every((row) => row.length === lesson.comparison.headers.length));
  check("知识讲解条目 ≥ 7", lesson.knowledge.length >= 7);
  const qids = new Set(lesson.exercises.map((q) => q.id));
  check("题目 id 唯一", qids.size === lesson.exercises.length);

  for (const q of lesson.exercises) {
    levelCount[q.level] += 1;
    check(`${q.id}: 4 个选项且 correctIndex 有效`, q.options.length === 4 && q.correctIndex >= 0 && q.correctIndex < 4);
    check(`${q.id}: 每个选项都有解析`, q.options.every((o) => o.text.length > 0 && o.note.length > 10));
    check(`${q.id}: 选项文本互不相同`, new Set(q.options.map((o) => o.text)).size === q.options.length);

    const v = q.verify;
    let brute;
    switch (v.kind) {
      case "add":
        brute = v.args.reduce((a, b) => a + b, 0);
        break;
      case "mul":
        brute = v.args.reduce((a, b) => a * b, 1);
        break;
      case "A":
        brute = bfPermutations(v.args[0], v.args[1]);
        break;
      case "C":
        brute = bfCombinations(v.args[0], v.args[1]);
        break;
      case "pow":
        brute = bfPow(v.args[0], v.args[1]);
        break;
      case "CR":
        brute = bfCombRep(v.args[0], v.args[1]);
        break;
      case "fact":
        brute = bfFactorial(v.args[0]);
        break;
      case "custom":
        brute = customChecks[q.id]?.();
        break;
      default:
        brute = undefined;
    }
    check(`${q.id}: 穷举值 ${brute} = 声明值 ${v.expected}`, brute === v.expected);

    const correct = q.options[q.correctIndex];
    const plain = String(v.expected);
    const withComma = v.expected.toLocaleString("en-US");
    const mentioned = [correct.text, correct.note, q.explanation].some(
      (s) => s.includes(plain) || s.includes(withComma),
    );
    check(`${q.id}: 正确选项/解析中包含正确数值 ${v.expected}`, mentioned);

    // 选项里的数字不应让别的选项也等于正确答案
    const dupCorrect = q.options.filter(
      (o, i) => i !== q.correctIndex && /^\d+/.test(o.text) && Number.parseInt(o.text.replace(/,/g, ""), 10) === v.expected && /^\d+/.test(correct.text),
    );
    check(`${q.id}: 没有其他选项与正确答案数值相同`, dupCorrect.length === 0);
  }
}

console.log(
  `\n题型总计：基础 ${levelCount.basic}，应用 ${levelCount.application}，综合 ${levelCount.comprehensive}`,
);

// ---------- 4. KaTeX 语法检查 ----------
console.log("\n[4] KaTeX 语法检查");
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
function walk(label, value) {
  if (typeof value === "string") {
    scanText(label, value);
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => walk(`${label}[${i}]`, item));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (key === "latex" || key === "symbol") {
        texCount += 1;
        checkTex(`${label}.${key}`, item);
      } else if (
        (key === "substitution" || key === "formulas") &&
        Array.isArray(item) &&
        item.every((entry) => typeof entry === "string")
      ) {
        // substitution / summary.formulas 都是纯 KaTeX 源码
        item.forEach((tex, i) => {
          texCount += 1;
          checkTex(`${label}.${key}[${i}]`, tex);
        });
      } else {
        walk(`${label}.${key}`, item);
      }
    }
  }
}
for (const id of [11, 12, 13, 14, 15]) {
  walk(`lesson${id}`, lessonModules[id]);
}
console.log(`  已检查 ${texCount} 段公式`);

fs.rmSync(tmp, { recursive: true, force: true });

console.log(failures === 0 ? "\n全部验证通过" : `\n共 ${failures} 项失败`);
process.exit(failures === 0 ? 0 : 1);
