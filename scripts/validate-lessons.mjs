import fs from "fs";

const text = fs.readFileSync("features/probability/data/lessons.ts", "utf8");
const titles = [...text.matchAll(/^\s{4}title: "([^"]+)",$/gm)].map((m) => m[1]);
const ids = [...text.matchAll(/^\s{4}id: (\d+),$/gm)].map((m) => Number(m[1]));

const expected = {
  1: "什么是随机事件？",
  11: "加法计数原理",
  26: "二项分布",
  50: "数字特征综合应用",
  100: "概率论综合实践",
};

console.log("count", titles.length);
for (const [id, title] of Object.entries(expected)) {
  const idx = Number(id) - 1;
  console.log(
    `lesson ${id}:`,
    titles[idx] === title ? "OK" : `FAIL got ${titles[idx]}`,
  );
}
console.log(
  "ids continuous",
  ids.length === 100 && ids.every((v, i) => v === i + 1),
);
