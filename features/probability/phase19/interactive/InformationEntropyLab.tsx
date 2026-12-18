"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { BlockMath } from "react-katex";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Dices, Download, Plus, Trash2, Upload } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, randomSeed } from "../../phase14/utils/random";
import { NumInput } from "../../phase17/components/NumInput";
import { AXIS_TICK, COLORS, ChartBox, ErrorList, fmtNum, fmtPercent } from "../../phase18/components/LabKit";
import { csvLines, downloadText, readFileText, splitCsvLine, toCsvText } from "../utils/csv";
import {
  entropy,
  entropyCurve,
  entropyTerm,
  frequencies,
  huffman,
  maxEntropy,
  normalize,
  parseDistributionCsv,
  sampleCounts,
  selfInformation,
  setComponent,
  validateDistribution,
} from "../utils/information-entropy";

const BAR_COLORS = [COLORS.blue, COLORS.orange, COLORS.green, COLORS.purple, COLORS.red, "#0891B2", "#DB2777", COLORS.slate];

const PRESETS: { name: string; labels: string[]; probs: number[] }[] = [
  { name: "生产线 A（98% 合格）", labels: ["合格", "不合格"], probs: [0.98, 0.02] },
  { name: "生产线 B（50% 合格）", labels: ["合格", "不合格"], probs: [0.5, 0.5] },
  { name: "掷硬币", labels: ["正面", "反面"], probs: [0.5, 0.5] },
  { name: "三分类：一等 / 二等 / 不合格", labels: ["一等品", "二等品", "不合格"], probs: [0.7, 0.2, 0.1] },
  { name: "四分类：故障类型", labels: ["电气", "机械", "软件", "其他"], probs: [0.4, 0.3, 0.2, 0.1] },
];

function makeCategories(n: number): { labels: string[]; probs: number[] } {
  return { labels: Array.from({ length: n }, (_, i) => `结果${i + 1}`), probs: Array.from({ length: n }, () => 1 / n) };
}

const bitText = (v: number) => (Number.isFinite(v) ? `${fmtNum(v, 4)} bit` : "∞（不会发生）");

/** 第 97 课：信息熵实验室 */
export function InformationEntropyLab() {
  const [labels, setLabels] = useState<string[]>(PRESETS[0].labels);
  const [probs, setProbs] = useState<number[]>(PRESETS[0].probs);
  const [keepSum, setKeepSum] = useState(true);
  const [focus, setFocus] = useState(1);
  const [history, setHistory] = useState<number[]>(() => [entropy(PRESETS[0].probs)]);
  const [sample, setSample] = useState<{ n: number; counts: number[] } | null>(null);
  const [csvText, setCsvText] = useState("");
  const [csvMsg, setCsvMsg] = useState<string[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const n = probs.length;
  const errors = validateDistribution(probs);
  const valid = errors.length === 0;
  const H = valid ? entropy(probs) : Number.NaN;
  const Hmax = maxEntropy(n);
  const code = valid ? huffman(probs) : null;
  const k = Math.min(focus, n - 1);

  const apply = (nextLabels: string[], nextProbs: number[]) => {
    setLabels(nextLabels);
    setProbs(nextProbs);
    setSample(null);
    if (validateDistribution(nextProbs).length === 0) setHistory((h) => [...h, entropy(nextProbs)].slice(-80));
  };
  const editProb = (i: number, v: number) => {
    setFocus(i);
    apply(labels, keepSum ? setComponent(probs, i, v) : probs.map((p, j) => (j === i ? v : p)));
  };
  const setCount = (m: number) => {
    const c = makeCategories(m);
    apply(c.labels, c.probs);
    setFocus(0);
  };
  const addCategory = () => {
    if (n >= 8) return;
    apply([...labels, `结果${n + 1}`], [...probs, 0]);
  };
  const removeCategory = (i: number) => {
    if (n <= 2) return;
    const rest = probs.filter((_, j) => j !== i);
    apply(
      labels.filter((_, j) => j !== i),
      keepSum ? normalize(rest) : rest,
    );
  };

  const importCsv = (text: string) => {
    const res = parseDistributionCsv(csvLines(text).map(splitCsvLine));
    if (res.values.length < 2 || res.values.length > 8) {
      setCsvMsg([`需要 2～8 种结果，识别到 ${res.values.length} 种。`, ...res.errors]);
      return;
    }
    const total = res.values.reduce((a, b) => a + b, 0);
    if (total <= 0) {
      setCsvMsg(["数值全为 0，无法得到概率分布。"]);
      return;
    }
    const isProb = Math.abs(total - 1) < 1e-6;
    apply(res.labels, normalize(res.values));
    setCsvMsg([isProb ? `已导入 ${res.values.length} 种结果的概率。` : `已导入 ${res.values.length} 种结果的次数（共 ${total}），已换算成频率 = 次数 / 总数。`, ...res.errors.map((e) => `已跳过：${e}`)]);
  };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await readFileText(file);
    setCsvText(text);
    importCsv(text);
  };
  const exportCsv = () => {
    const rows = probs.map((p, i) => [labels[i], Number(p.toFixed(8)), Number.isFinite(selfInformation(p)) ? Number(selfInformation(p).toFixed(6)) : "inf", Number(entropyTerm(p).toFixed(6))]);
    downloadText("信息熵分布.csv", toCsvText(["结果", "概率", "信息量(bit)", "熵贡献(bit)"], rows));
  };

  const barData = probs.map((p, i) => ({ name: labels[i], p, info: Number.isFinite(selfInformation(p)) ? selfInformation(p) : null }));
  const curve = valid ? entropyCurve(probs, k) : [];
  const compare = [
    { name: `均匀分布（${n} 种）`, h: Hmax },
    { name: "高度偏向一种", h: entropy(setComponent(Array.from({ length: n }, () => 1 / n), 0, 0.9)) },
    { name: "完全确定", h: 0 },
    { name: "当前分布", h: H },
  ];
  const freq = sample ? frequencies(sample.counts) : null;

  const termsTex = valid ? `H=-\\left(${probs.map((p) => (p > 0 ? `${fmtNum(p, 4)}\\log_2${fmtNum(p, 4)}` : "0\\log_2 0")).join("+")}\\right)` : "";
  const sumTex = valid ? `H=${probs.map((p) => fmtNum(entropyTerm(p), 4)).join("+")}=${fmtNum(H, 4)}\\text{ bit}` : "";

  return (
    <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#64748B]">结果种类</span>
          {[2, 3, 4].map((m) => (
            <Chip key={m} active={n === m && labels[0] === "结果1"} onClick={() => setCount(m)}>
              {m === 2 ? "二分类" : m === 3 ? "三分类" : "四分类"}
            </Chip>
          ))}
          <ActionButton onClick={addCategory} disabled={n >= 8}>
            <Plus className="h-4 w-4" />
            自定义：增加一种结果
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#64748B]">案例</span>
          {PRESETS.map((p) => (
            <Chip key={p.name} active={labels.join() === p.labels.join() && probs.join() === p.probs.join()} onClick={() => apply(p.labels, p.probs)}>
              {p.name}
            </Chip>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-[#334155]">
          <input type="checkbox" checked={keepSum} onChange={(e) => setKeepSum(e.target.checked)} className="h-4 w-4 accent-[#2563EB]" />
          调整某一项时，其余各项按原比例自动分配剩余概率（保持总和为 1）
        </label>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">各结果的概率（拖动滑块或输入百分数）</p>
          {probs.map((p, i) => (
            <div key={i} className={`grid grid-cols-[96px_minmax(0,1fr)_88px_28px] items-center gap-2 rounded-lg px-1 py-1 ${i === k ? "bg-[#EFF6FF]" : ""}`}>
              <input
                value={labels[i]}
                onChange={(e) => setLabels((ls) => ls.map((l, j) => (j === i ? e.target.value : l)))}
                aria-label={`结果 ${i + 1} 名称`}
                className="w-full rounded-md border border-[#CBD5E1] px-2 py-1 text-xs outline-none focus:border-[#2563EB]"
                style={{ color: BAR_COLORS[i % BAR_COLORS.length] }}
              />
              <input type="range" min={0} max={1} step={0.005} value={p} onChange={(e) => editProb(i, Number(e.target.value))} aria-label={`${labels[i]} 的概率`} className="accent-[#2563EB]" />
              <span className="flex items-center gap-1">
                <NumInput label={`${labels[i]} 概率（%）`} value={Math.round(p * 1e6) / 1e4} onCommit={(v) => editProb(i, v / 100)} step={0.5} min={0} max={100} className="text-xs" />
                <span className="text-xs text-[#64748B]">%</span>
              </span>
              <button type="button" onClick={() => removeCategory(i)} disabled={n <= 2} aria-label={`删除 ${labels[i]}`} className="rounded-md p-1 text-[#94A3B8] hover:text-[#DC2626] disabled:opacity-30">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <p className="text-xs text-[#64748B]">
            概率之和：{fmtNum(probs.reduce((a, b) => a + b, 0), 6)}
            {!keepSum ? "（手动模式：请保证总和为 1）" : ""}
          </p>
          {!valid ? (
            <div className="space-y-2">
              <ErrorList errors={errors} />
              <ActionButton onClick={() => apply(labels, normalize(probs))}>归一化（按比例缩放到总和为 1）</ActionButton>
            </div>
          ) : null}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="总信息熵 H(X)" value={Number.isFinite(H) ? `${fmtNum(H, 4)} bit` : "—"} tone="blue" />
            <StatCard label={`最大可能熵 log₂${n}`} value={`${fmtNum(Hmax, 4)} bit`} hint={`${n} 种结果等可能时达到`} />
            <StatCard label="当前熵 / 最大熵" value={Number.isFinite(H) ? fmtPercent(H / Hmax, 1) : "—"} tone="orange" hint="越接近 100%，越接近“完全无法预测”" />
            <StatCard label="平均需要几个“是/否”问题" value={code ? fmtNum(code.average, 4) : "—"} tone="green" hint="最优提问策略（霍夫曼编码）的平均长度，满足 H ≤ L < H + 1" />
          </div>
          {valid ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm">
              <BlockMath math={termsTex} />
              <BlockMath math={sumTex} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white p-3">
        <table className="w-full min-w-[560px] text-xs tabular-nums">
          <thead className="bg-[#F8FAFC] text-[#64748B]">
            <tr>
              <th className="px-2 py-1 text-left">结果</th>
              <th className="px-2 py-1 text-right">概率 pᵢ</th>
              <th className="px-2 py-1 text-right">信息量 −log₂pᵢ</th>
              <th className="px-2 py-1 text-right">熵贡献 −pᵢlog₂pᵢ</th>
              <th className="px-2 py-1 text-left">最优提问编码</th>
            </tr>
          </thead>
          <tbody>
            {probs.map((p, i) => (
              <tr key={i} className="border-t border-[#F1F5F9]">
                <td className="px-2 py-1" style={{ color: BAR_COLORS[i % BAR_COLORS.length] }}>
                  {labels[i]}
                </td>
                <td className="px-2 py-1 text-right">{fmtNum(p, 4)}</td>
                <td className="px-2 py-1 text-right">{bitText(selfInformation(p))}</td>
                <td className="px-2 py-1 text-right">{p === 0 ? "0（约定 0·log₂0 = 0）" : `${fmtNum(entropyTerm(p), 4)} bit`}</td>
                <td className="px-2 py-1 font-mono">{code ? (p === 0 ? "—" : code.codes[i] || "（无需提问）") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-xs leading-6 text-[#64748B]">越少见的结果，一旦发生带来的信息量越大；但它发生的概率小，所以对平均值（熵）的贡献不一定大。</p>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <ChartBox title="概率分布图（横轴：不同结果；纵轴：概率）">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={AXIS_TICK} />
              <YAxis domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
              <Tooltip formatter={(v) => fmtPercent(Number(v), 2)} />
              <ReferenceLine y={1 / n} stroke="#94A3B8" strokeDasharray="4 4" label={{ value: "均匀", fontSize: 10, fill: "#64748B", position: "right" }} />
              <Bar dataKey="p" name="概率" isAnimationActive={false}>
                {barData.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title={`熵变化曲线：调整“${labels[k]}”的概率（其余按比例分配）`} note="红点 = 当前分布。拖动任意一项滑块，这条曲线就换成该项。二分类时它就是著名的二元熵曲线：p = 0.5 时最高（1 bit），p = 0 或 1 时为 0。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="x" type="number" domain={[0, 1]} tick={AXIS_TICK} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} label={{ value: `P(${labels[k]})`, position: "insideBottomRight", offset: -2, fontSize: 11 }} />
              <YAxis domain={[0, Math.ceil(Hmax * 10) / 10]} tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 4)} bit`} labelFormatter={(l) => `P = ${fmtPercent(Number(l), 1)}`} />
              <ReferenceLine y={Hmax} stroke="#94A3B8" strokeDasharray="4 4" />
              <Line dataKey="h" name="H" stroke={COLORS.purple} strokeWidth={2} dot={false} isAnimationActive={false} />
              {valid ? <ReferenceDot x={probs[k]} y={H} r={5} fill={COLORS.red} /> : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title="你每次调整后，信息熵的变化记录" note="横轴是第几次调整。把一项概率推向 100%，熵会一路下降到 0。">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history.map((h, i) => ({ i, h }))} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="i" tick={AXIS_TICK} />
              <YAxis domain={[0, 3]} tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 4)} bit`} />
              <Line dataKey="h" name="H" stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartBox>
        <ChartBox title={`对比实验：${n} 种结果时，不同分布的熵`} note="均匀分布的熵最大（= log₂n），完全确定的分布熵为 0。">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compare} margin={{ top: 8, right: 8, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={AXIS_TICK} />
              <YAxis tick={AXIS_TICK} />
              <Tooltip formatter={(v) => `${fmtNum(Number(v), 4)} bit`} />
              <Bar dataKey="h" name="熵" isAnimationActive={false}>
                {compare.map((c, i) => (
                  <Cell key={c.name} fill={i === 3 ? COLORS.red : COLORS.blue} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">抽样实验：用观察频率估计熵</p>
          <div className="flex flex-wrap gap-2">
            {[20, 200, 2000, 20000].map((m) => (
              <ActionButton key={m} onClick={() => valid && setSample({ n: m, counts: sampleCounts(probs, m, createRng(randomSeed())) })} disabled={!valid}>
                <Dices className="h-4 w-4" />
                抽样 {m} 次
              </ActionButton>
            ))}
          </div>
          {sample && freq ? (
            <div className="space-y-1 text-sm">
              <table className="w-full text-xs tabular-nums">
                <thead className="text-[#64748B]">
                  <tr>
                    <th className="text-left">结果</th>
                    <th className="text-right">次数</th>
                    <th className="text-right">频率</th>
                    <th className="text-right">真实概率</th>
                  </tr>
                </thead>
                <tbody>
                  {sample.counts.map((c, i) => (
                    <tr key={i}>
                      <td>{labels[i]}</td>
                      <td className="text-right">{c}</td>
                      <td className="text-right">{fmtNum(freq[i], 4)}</td>
                      <td className="text-right text-[#64748B]">{fmtNum(probs[i], 4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                用频率计算的熵 = <b>{fmtNum(entropy(freq), 4)} bit</b>，真实熵 = {fmtNum(H, 4)} bit。
              </p>
              <p className="text-xs leading-5 text-[#64748B]">样本越大，频率越接近概率，估计的熵越接近真实值。样本很小时，罕见结果可能一次也没出现，熵常被低估。</p>
            </div>
          ) : (
            <p className="text-xs text-[#94A3B8]">点击按钮，按当前分布随机生成结果。</p>
          )}
        </div>
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
          <p className="text-sm font-semibold text-[#0F172A]">CSV 导入 / 导出</p>
          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={4}
            spellCheck={false}
            placeholder={"结果,次数\n合格,980\n不合格,20"}
            aria-label="分布 CSV"
            className="w-full resize-y rounded-lg border border-[#CBD5E1] px-2 py-1 font-mono text-xs leading-5 outline-none focus:border-[#2563EB]"
          />
          <p className="text-xs text-[#64748B]">每行：结果名称,概率或次数（次数会自动换算成频率）。第一行可以是表头。</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => importCsv(csvText)}>
              <Upload className="h-4 w-4" />
              导入文本
            </ActionButton>
            <ActionButton onClick={() => fileRef.current?.click()}>选择 CSV 文件</ActionButton>
            <ActionButton onClick={exportCsv} disabled={!valid}>
              <Download className="h-4 w-4" />
              导出当前分布 CSV
            </ActionButton>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={onFile} />
          </div>
          {csvMsg ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs leading-5 text-[#334155]">
              {csvMsg.slice(0, 6).map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Notice tone="blue">结果越不确定（概率越平均），熵通常越大；某个结果的概率为 1 时，熵为 0——结果完全可以预测。</Notice>
        <Notice tone="orange">
          熵衡量的是“结果有多难预测”，不是故障概率，也不是风险大小。生产线 A 的熵（{fmtNum(entropy([0.98, 0.02]), 4)} bit）很小，但如果它的 2% 不合格品会造成严重事故，风险仍然可能很大；风险还要结合损失大小来评估。
        </Notice>
      </div>
    </div>
  );
}
