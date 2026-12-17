"use client";

import "katex/dist/katex.min.css";
import { useMemo, useState } from "react";
import { BlockMath } from "react-katex";
import { RefreshCw } from "lucide-react";
import { RichText } from "../../phase02/components/RichText";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { NormalChart } from "../charts/NormalChart";
import { NumberField } from "../components/NumberField";
import {
  clamp,
  createSeededRng,
  fnum,
  fpct,
  normalPdf,
  standardCdf,
  standardNormals,
  standardPdf,
  standardUpperTail,
  standardize,
  summarize,
  toRaw,
  zScore,
} from "../utils/normal";

interface Line {
  mu: number;
  sigma: number;
  x: number;
}

const DEFAULT_A: Line = { mu: 500, sigma: 2, x: 504 };
const DEFAULT_B: Line = { mu: 1000, sigma: 4, x: 1008 };

const PRESETS: { id: string; label: string; a: Line; b: Line }[] = [
  { id: "default", label: "默认：A(500, 2)，B(1000, 4)", a: DEFAULT_A, b: DEFAULT_B },
  { id: "unequal", label: "B 更稳定：σ_B = 1", a: DEFAULT_A, b: { mu: 1000, sigma: 1, x: 1008 } },
  { id: "same-mean", label: "同一平均值 500，σ 不同", a: DEFAULT_A, b: { mu: 500, sigma: 5, x: 504 } },
];

const SAMPLE = 2000;

function tex(value: number, digits = 4): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

interface LineEditorProps {
  name: string;
  tone: string;
  line: Line;
  onChange: (line: Line) => void;
}

function LineEditor({ name, tone, line, onChange }: LineEditorProps) {
  return (
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-3">
      <h4 className={`text-sm font-semibold ${tone}`}>{name}</h4>
      <div className="grid grid-cols-3 gap-3">
        <NumberField label="平均重量 μ（克）" value={line.mu} min={-1e6} max={1e6} onCommit={(mu) => onChange({ ...line, mu })} rangeMessage="请输入 −1000000 到 1000000 之间的数" />
        <NumberField
          label="标准差 σ（克）"
          value={line.sigma}
          min={0}
          max={1e6}
          minExclusive
          onCommit={(sigma) => onChange({ ...line, sigma })}
          rangeMessage="标准差 σ 必须大于 0"
        />
        <NumberField label="产品实际重量 x（克）" value={line.x} min={-1e6} max={1e6} onCommit={(x) => onChange({ ...line, x })} rangeMessage="请输入 −1000000 到 1000000 之间的数" />
      </div>
    </div>
  );
}

function RawChart({ title, line, color, z }: { title: string; line: Line; color: string; z: number }) {
  const lo = Math.min(line.mu - 4 * line.sigma, line.x - 0.8 * line.sigma);
  const hi = Math.max(line.mu + 4 * line.sigma, line.x + 0.8 * line.sigma);
  const f = (x: number) => normalPdf(x, line.mu, line.sigma);
  return (
    <div className="space-y-1">
      <h5 className="text-sm font-semibold text-[#0F172A]">{title}</h5>
      <NormalChart
        xMin={lo}
        xMax={hi}
        yMax={f(line.mu) * 1.25}
        curves={[{ fn: f, color }]}
        shades={[{ lo: Math.min(line.mu, line.x), hi: Math.max(line.mu, line.x), color, opacity: 0.35 }]}
        markers={[{ x: line.mu, label: `μ=${tex(line.mu, 3)}`, color: "#475569", align: "middle" }]}
        dots={[{ x: line.x, y: f(line.x), color: "#EA580C", label: `x=${tex(line.x, 3)}（Z=${fnum(z, 2)}）` }]}
        xLabel="重量 x（克）"
        yLabel="f(x)"
        showLegend={false}
        ariaLabel={`${title}的正态分布曲线与产品位置`}
        readout={(x) => `x = ${fnum(x, 3)} 克，Z = ${fnum(zScore(x, line.mu, line.sigma), 3)}`}
      />
    </div>
  );
}

/** 第 37 课：双生产线质量比较器——标准化前后对比 */
export function StandardizeLab() {
  const [a, setA] = useState<Line>(DEFAULT_A);
  const [b, setB] = useState<Line>(DEFAULT_B);
  const [presetId, setPresetId] = useState("default");
  const [seed, setSeed] = useState(11);

  const zA = zScore(a.x, a.mu, a.sigma);
  const zB = zScore(b.x, b.mu, b.sigma);
  const tailA = 2 * standardUpperTail(Math.abs(zA));
  const tailB = 2 * standardUpperTail(Math.abs(zB));
  const zWin = clamp(Math.max(4, Math.abs(zA) + 0.9, Math.abs(zB) + 0.9), 4, 12);

  const zsA = useMemo(() => standardNormals(SAMPLE, createSeededRng(seed)), [seed]);
  const zsB = useMemo(() => standardNormals(SAMPLE, createSeededRng(seed + 1000)), [seed]);
  const rawA = useMemo(() => toRaw(zsA, a.mu, a.sigma), [zsA, a.mu, a.sigma]);
  const rawB = useMemo(() => toRaw(zsB, b.mu, b.sigma), [zsB, b.mu, b.sigma]);
  const stdA = useMemo(() => standardize(rawA, a.mu, a.sigma), [rawA, a.mu, a.sigma]);
  const stdB = useMemo(() => standardize(rawB, b.mu, b.sigma), [rawB, b.mu, b.sigma]);
  const rows = [
    { name: "生产线 A", raw: summarize(rawA), std: summarize(stdA) },
    { name: "生产线 B", raw: summarize(rawB), std: summarize(stdB) },
  ];

  function applyPreset(id: string) {
    const preset = PRESETS.find((item) => item.id === id);
    if (preset) {
      setPresetId(id);
      setA(preset.a);
      setB(preset.b);
    }
  }

  const verdict =
    Math.abs(Math.abs(zA) - Math.abs(zB)) < 1e-9
      ? "两件产品偏离各自平均值的程度完全相同"
      : Math.abs(zA) > Math.abs(zB)
        ? "生产线 A 的这件产品相对更偏离平均值"
        : "生产线 B 的这件产品相对更偏离平均值";

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="预设参数">
          {PRESETS.map((preset) => (
            <Chip key={preset.id} active={presetId === preset.id} onClick={() => applyPreset(preset.id)}>
              {preset.label}
            </Chip>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <LineEditor
            name="生产线 A"
            tone="text-[#1D4ED8]"
            line={a}
            onChange={(next) => {
              setA(next);
              setPresetId("custom");
            }}
          />
          <LineEditor
            name="生产线 B"
            tone="text-[#9A3412]"
            line={b}
            onChange={(next) => {
              setB(next);
              setPresetId("custom");
            }}
          />
        </div>
        <p className="text-xs leading-5 text-[#64748B]">输入框只接受有效数字，标准差必须大于 0；输入无效时不会更新图形。</p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <StatCard label="生产线 A：Z 分数" value={fnum(zA, 3)} tone="blue" hint={`偏离 ${fnum(Math.abs(a.x - a.mu), 3)} 克`} />
        <StatCard label="生产线 B：Z 分数" value={fnum(zB, 3)} tone="orange" hint={`偏离 ${fnum(Math.abs(b.x - b.mu), 3)} 克`} />
        <StatCard label="A 更极端的概率 P(|Z|≥|z|)" value={fpct(tailA, 3)} tone="slate" hint="比这件产品偏离更远的占比" />
        <StatCard label="B 更极端的概率 P(|Z|≥|z|)" value={fpct(tailB, 3)} tone="slate" hint="比这件产品偏离更远的占比" />
      </div>
      <Notice tone="green">结论：{verdict}（|Z_A|={fnum(Math.abs(zA), 3)}，|Z_B|={fnum(Math.abs(zB), 3)}）。重量差（{fnum(Math.abs(a.x - a.mu), 2)} 克与 {fnum(Math.abs(b.x - b.mu), 2)} 克）不能直接比较，Z 分数可以。</Notice>

      <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-white p-4">
        <h4 className="text-sm font-semibold text-[#1D4ED8]">标准化计算过程</h4>
        <div className="grid gap-x-4 md:grid-cols-2">
          <div className="overflow-x-auto">
            <BlockMath math={`Z_A=\\frac{x-\\mu}{\\sigma}=\\frac{${tex(a.x, 3)}-${tex(a.mu, 3)}}{${tex(a.sigma, 3)}}=\\frac{${tex(a.x - a.mu, 4)}}{${tex(a.sigma, 3)}}=${tex(zA, 4)}`} />
          </div>
          <div className="overflow-x-auto">
            <BlockMath math={`Z_B=\\frac{x-\\mu}{\\sigma}=\\frac{${tex(b.x, 3)}-${tex(b.mu, 3)}}{${tex(b.sigma, 3)}}=\\frac{${tex(b.x - b.mu, 4)}}{${tex(b.sigma, 3)}}=${tex(zB, 4)}`} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3" aria-label="标准化之前">
          <h4 className="text-sm font-semibold text-[#0F172A]">左侧：标准化之前——两条生产线的原始重量分布</h4>
          <RawChart title={`生产线 A：N(${tex(a.mu, 3)}, ${tex(a.sigma, 3)}²)`} line={a} color="#2563EB" z={zA} />
          <RawChart title={`生产线 B：N(${tex(b.mu, 3)}, ${tex(b.sigma, 3)}²)`} line={b} color="#EA580C" z={zB} />
          <p className="text-xs leading-5 text-[#64748B]">两条曲线的中心位置、横轴刻度完全不同，无法在同一把尺子上直接比较。</p>
        </section>

        <section className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3" aria-label="标准化之后">
          <h4 className="text-sm font-semibold text-[#0F172A]">右侧：标准化之后——同一条标准正态曲线 N(0, 1)</h4>
          <NormalChart
            xMin={-zWin}
            xMax={zWin}
            yMax={0.46}
            curves={[{ fn: standardPdf, color: "#1D4ED8", label: "标准正态密度 φ(z)" }]}
            shades={[
              { lo: Math.min(0, zA), hi: Math.max(0, zA), color: "#2563EB", opacity: 0.25, label: "0 到 Z_A" },
              { lo: Math.min(0, zB), hi: Math.max(0, zB), color: "#EA580C", opacity: 0.25, label: "0 到 Z_B" },
            ]}
            markers={[{ x: 0, label: "0", color: "#475569", align: "middle" }]}
            dots={[
              { x: zA, y: standardPdf(zA), color: "#2563EB", label: `A: Z=${fnum(zA, 2)}` },
              { x: zB, y: standardPdf(zB), color: "#EA580C", label: `B: Z=${fnum(zB, 2)}` },
            ]}
            xLabel="标准分数 z"
            yLabel="φ(z)"
            ariaLabel="标准正态分布曲线，标出两条生产线产品的 Z 分数"
            readout={(z) => `z = ${fnum(z, 3)}，φ(z) = ${fnum(standardPdf(z), 4)}，Φ(z) = ${fnum(standardCdf(z), 4)}`}
          />
          <p className="text-xs leading-5 text-[#64748B]">
            标准化后，两条生产线的数据都落在同一条曲线上，横轴是“距离平均值多少个标准差”，可以直接比较位置。
          </p>
        </section>
      </div>

      <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#0F172A]">验证：各抽取 {SAMPLE.toLocaleString("en-US")} 件产品，标准化前后的平均值与标准差</h4>
          <ActionButton onClick={() => setSeed(Math.floor(Math.random() * 1000000))}>
            <RefreshCw className="h-4 w-4" />
            重新抽样
          </ActionButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                <th className="py-2 font-medium">生产线</th>
                <th className="py-2 text-right font-medium">原始平均值（克）</th>
                <th className="py-2 text-right font-medium">原始标准差（克）</th>
                <th className="py-2 text-right font-medium">标准化后平均值</th>
                <th className="py-2 text-right font-medium">标准化后标准差</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-b border-[#F1F5F9] last:border-0">
                  <td className="py-2 font-semibold text-[#0F172A]">{row.name}</td>
                  <td className="py-2 text-right tabular-nums">{fnum(row.raw.mean, 3)}</td>
                  <td className="py-2 text-right tabular-nums">{fnum(Math.sqrt(row.raw.variance), 3)}</td>
                  <td className="py-2 text-right font-semibold tabular-nums text-[#166534]">{fnum(row.std.mean, 3)}</td>
                  <td className="py-2 text-right font-semibold tabular-nums text-[#166534]">{fnum(Math.sqrt(row.std.variance), 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-6 text-[#64748B]">
          <RichText text="无论原来的 $\mu$、$\sigma$ 是多少，标准化后的平均值都接近 0、标准差都接近 1——这就是 $Z\sim N(0,1)$。" />
        </p>
      </div>
    </div>
  );
}
