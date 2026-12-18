"use client";

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Plus, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { ActionButton, Chip, Notice, StatCard } from "../../phase05/interactive/ui";
import { createRng, normal, randomSeed } from "../../phase14/utils/random";
import { fmt } from "../../phase14/utils/statistics";
import { DistributionCurve } from "../../phase15/components/DistributionCurve";
import { AlphaPicker, KindBadge, Panel, Verdict } from "../components/LabParts";
import { pearson } from "../utils/correlation";
import { fmtP } from "../utils/statistical-distributions";

interface Point {
  id: number;
  x: number;
  y: number;
}

const DEFAULT_POINTS: Point[] = [
  [2, 20],
  [3, 25],
  [4, 28],
  [5, 35],
  [6, 38],
  [7, 43],
].map(([x, y], i) => ({ id: i + 1, x, y }));

const round1 = (v: number) => Math.round(v * 10) / 10;

function generate(kind: "positive" | "negative" | "weak", n: number): Point[] {
  const rng = createRng(randomSeed());
  return Array.from({ length: n }, (_, i) => {
    const x = round1(1 + (9 * (i + rng())) / n);
    let y: number;
    if (kind === "positive") y = 12 + 4.2 * x + normal(0, 3, rng);
    else if (kind === "negative") y = 55 - 3.8 * x + normal(0, 3, rng);
    else y = 32 + 0.4 * x + normal(0, 8, rng);
    return { id: i + 1, x, y: round1(Math.max(0, y)) };
  });
}

/** 第 85 课：广告与销售相关性实验室 */
export function CorrelationLab() {
  const [points, setPoints] = useState<Point[]>(DEFAULT_POINTS);
  const [alpha, setAlpha] = useState(0.05);
  const [showResiduals, setShowResiduals] = useState(true);
  const nextId = useRef(100);

  const res = useMemo(() => pearson(points.map((p) => p.x), points.map((p) => p.y), alpha), [points, alpha]);

  const update = (id: number, key: "x" | "y", text: string) => {
    const v = Number(text);
    if (text.trim() === "" || !Number.isFinite(v)) return;
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, [key]: v } : p)));
  };
  const addPoint = (x?: number, y?: number) => {
    const last = points[points.length - 1];
    nextId.current += 1;
    const px = x ?? (last ? round1(last.x + 1) : 2);
    const py = y ?? (res.ok ? round1(res.intercept + res.slope * px) : last ? last.y : 20);
    setPoints((prev) => [...prev, { id: nextId.current, x: px, y: py }]);
  };
  const remove = (id: number) => setPoints((prev) => prev.filter((p) => p.id !== id));

  const list = (key: "x" | "y") => (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
      <p className="mb-2 text-sm font-semibold text-[#0F172A]">{key === "x" ? "广告投入 x（万元）" : "销售额 y（万元）"}</p>
      <ol className="max-h-[360px] space-y-1 overflow-y-auto pr-1">
        {points.map((p, i) => (
          <li key={p.id} className="flex items-center gap-2">
            <span className="w-12 shrink-0 text-xs text-[#64748B]">第 {i + 1} 月</span>
            <CellInput value={p[key]} onCommit={(t) => update(p.id, key, t)} label={`第 ${i + 1} 月${key === "x" ? "广告投入" : "销售额"}`} />
            {key === "x" ? (
              <button type="button" onClick={() => remove(p.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label={`删除第 ${i + 1} 月`}>
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <div className="space-y-5 rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-4 sm:p-5">
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <ActionButton onClick={() => addPoint()}>
          <Plus className="h-4 w-4" />
          添加数据点
        </ActionButton>
        <ActionButton onClick={() => setPoints(generate("positive", 12))}>
          <Shuffle className="h-4 w-4" />
          生成正相关数据
        </ActionButton>
        <ActionButton onClick={() => setPoints(generate("negative", 12))}>
          <Shuffle className="h-4 w-4" />
          生成负相关数据
        </ActionButton>
        <ActionButton onClick={() => setPoints(generate("weak", 12))}>
          <Shuffle className="h-4 w-4" />
          生成弱相关数据
        </ActionButton>
        <ActionButton onClick={() => setPoints(DEFAULT_POINTS)}>
          <RotateCcw className="h-4 w-4" />
          恢复教材数据
        </ActionButton>
      </div>

      <div className="grid gap-4 lg:grid-cols-[180px_minmax(0,1fr)_180px]">
        <div className="order-2 lg:order-1">{list("x")}</div>
        <div className="order-1 rounded-xl border border-[#E2E8F0] bg-white p-3 lg:order-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#0F172A]">散点图（拖动点修改数据，点击空白处添加点）</p>
            <Chip active={showResiduals} onClick={() => setShowResiduals((s) => !s)}>
              显示残差
            </Chip>
          </div>
          <Scatter points={points} setPoints={setPoints} res={res.ok ? res : null} showResiduals={showResiduals} onAdd={(x, y) => addPoint(x, y)} />
          <p className="mt-1 text-xs text-[#64748B]">
            蓝点：数据；橙线：最小二乘回归直线 {res.ok ? `ŷ = ${fmt(res.intercept, 3)} + ${fmt(res.slope, 3)}x` : ""}；红色竖线：残差 y − ŷ。
          </p>
        </div>
        <div className="order-3">{list("y")}</div>
      </div>

      {!res.ok ? (
        <Notice tone="red">{res.message}</Notice>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="样本数量 n" value={res.n} />
            <StatCard label="广告投入均值 x̄" value={fmt(res.meanX, 3)} />
            <StatCard label="销售额均值 ȳ" value={fmt(res.meanY, 3)} />
            <StatCard label="皮尔逊相关系数 r" value={fmt(res.r, 4)} tone="blue" hint={`r² = ${fmt(res.r2, 4)}`} />
            <StatCard label="相关方向" value={res.direction} tone={res.direction === "正相关" ? "blue" : res.direction === "负相关" ? "orange" : "slate"} />
            <StatCard label="相关强度" value={res.strength} hint="|r| ≥ 0.8 很强，0.6–0.8 较强，0.4–0.6 中等，0.2–0.4 较弱" />
            <StatCard label="回归斜率 b" value={fmt(res.slope, 4)} hint="广告每多 1 万元，销售额平均多多少万元" />
            <StatCard label="ρ 的 95% 置信区间" value={res.ci ? `[${fmt(res.ci[0], 3)}, ${fmt(res.ci[1], 3)}]` : "需要 n ≥ 4"} hint="Fisher z 变换近似" />
          </div>

          <Panel title="计算过程（实时）">
            <div className="grid gap-2 text-sm tabular-nums text-[#334155] sm:grid-cols-2">
              <p>Sxx = Σ(x − x̄)² = {fmt(res.sxx, 4)}</p>
              <p>Syy = Σ(y − ȳ)² = {fmt(res.syy, 4)}</p>
              <p>Sxy = Σ(x − x̄)(y − ȳ) = {fmt(res.sxy, 4)}</p>
              <p>
                r = Sxy / √(Sxx·Syy) = {fmt(res.sxy, 3)} / √({fmt(res.sxx, 3)} × {fmt(res.syy, 3)}) = <span className="font-semibold text-[#1D4ED8]">{fmt(res.r, 4)}</span>
              </p>
            </div>
          </Panel>

          <Panel
            title={
              <span className="flex flex-wrap items-center gap-2">
                相关性显著性检验 H₀: ρ = 0 vs H₁: ρ ≠ 0 <KindBadge kind="theory" />
              </span>
            }
          >
            <AlphaPicker alpha={alpha} onChange={setAlpha} />
            {res.test ? (
              <div className="mt-3 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <StatCard label="相关系数 r" value={fmt(res.r, 4)} />
                  <StatCard label="t 统计量" value={Number.isFinite(res.test.t) ? fmt(res.test.t, 4) : "∞（|r| = 1）"} tone="blue" hint="t = r√(n−2)/√(1−r²)" />
                  <StatCard label="自由度 df = n − 2" value={res.test.df} />
                  <StatCard label="双侧 P 值" value={fmtP(res.test.p)} tone="blue" />
                  <StatCard label="显著性水平 α" value={alpha.toFixed(2)} hint={`临界值 ±${fmt(res.test.critical, 3)}`} />
                </div>
                <DistributionCurve
                  df={res.test.df}
                  stat={Number.isFinite(res.test.t) ? res.test.t : null}
                  critical={{ lower: -res.test.critical, upper: res.test.critical }}
                  pDirection="two"
                  statLabel={`t = ${fmt(res.test.t, 3)}`}
                  ariaLabel="相关系数显著性检验的 t 分布"
                />
                <Verdict reject={res.test.reject}>
                  <p className="font-semibold">{res.test.reject ? "相关系数显著不为 0" : "没有足够证据说明总体相关系数不为 0"}</p>
                  <p>
                    {res.test.reject
                      ? `P = ${fmtP(res.test.p)} ≤ α = ${alpha}：广告投入与销售额之间存在统计显著的${res.r > 0 ? "正" : "负"}线性相关（r = ${fmt(res.r, 3)}，强度${res.strength}）。`
                      : `P = ${fmtP(res.test.p)} > α = ${alpha}：样本中的线性相关可能只是随机波动。这不代表两者毫无关系——可能样本太少，或者是非线性关系。`}
                  </p>
                  <p className="mt-1 text-xs">“显著”只说明 ρ 不太可能为 0，不代表相关很强；n 很大时，很弱的相关也会显著。</p>
                </Verdict>
                {res.n < 10 ? <Notice tone="orange">样本只有 {res.n} 个：检验依赖“独立观测、两变量近似二元正态”的条件，少数异常点就可能大幅改变 r。试着拖动一个点远离直线看看。</Notice> : null}
              </div>
            ) : (
              <Notice tone="orange">显著性检验需要至少 3 个数据点（自由度 n − 2 ≥ 1）。</Notice>
            )}
          </Panel>

          <Notice tone="orange">
            <span className="font-semibold">相关不代表因果。</span>
            广告投入和销售额相关，不一定说明广告投入是销售额变化的唯一原因：旺季时公司往往同时加大广告、销售也自然上升；产品价格、促销活动、市场需求也会同时影响两者。要判断因果，需要对照实验（例如随机选择地区投放广告）等设计。
          </Notice>
        </>
      )}
    </div>
  );
}

function CellInput({ value, onCommit, label }: { value: number; onCommit: (text: string) => void; label: string }) {
  const [text, setText] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (Number(text) !== value) setText(String(value));
  }
  const bad = text.trim() === "" || !Number.isFinite(Number(text));
  return (
    <input
      type="number"
      inputMode="decimal"
      step={0.1}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onCommit(e.target.value);
      }}
      aria-label={label}
      aria-invalid={bad}
      className={`w-full min-w-0 rounded-md border px-2 py-1 text-right text-sm tabular-nums outline-none focus:border-[#2563EB] ${bad ? "border-[#F87171] bg-[#FEF2F2]" : "border-[#CBD5E1] bg-white"}`}
    />
  );
}

interface ScatterProps {
  points: Point[];
  setPoints: (fn: (prev: Point[]) => Point[]) => void;
  res: { slope: number; intercept: number; fitted: number[]; meanX: number; meanY: number } | null;
  showResiduals: boolean;
  onAdd: (x: number, y: number) => void;
}

const W = 520;
const H = 360;
const PAD = { l: 48, r: 14, t: 14, b: 40 };

function niceDomain(values: number[]): [number, number] {
  if (values.length === 0) return [0, 10];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || Math.max(1, Math.abs(hi) * 0.2);
  return [Math.floor(lo - span * 0.15), Math.ceil(hi + span * 0.15)];
}

function Scatter({ points, setPoints, res, showResiduals, onAdd }: ScatterProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ id: number; domain: { x: [number, number]; y: [number, number] } } | null>(null);
  const liveX = niceDomain(points.map((p) => p.x));
  const liveY = niceDomain(points.map((p) => p.y));
  // 拖动期间锁定坐标轴，避免坐标轴随点移动而“跑掉”
  const [x0, x1] = drag ? drag.domain.x : liveX;
  const [y0, y1] = drag ? drag.domain.y : liveY;
  const sx = (x: number) => PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (y: number) => H - PAD.b - ((y - y0) / (y1 - y0)) * (H - PAD.t - PAD.b);

  const toData = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const x = x0 + ((pt.x - PAD.l) / (W - PAD.l - PAD.r)) * (x1 - x0);
    const y = y0 + ((H - PAD.b - pt.y) / (H - PAD.t - PAD.b)) * (y1 - y0);
    return { x: round1(Math.min(x1, Math.max(x0, x))), y: round1(Math.min(y1, Math.max(y0, y))) };
  };

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const d = toData(e);
    if (!d) return;
    setPoints((prev) => prev.map((p) => (p.id === drag.id ? { ...p, x: d.x, y: d.y } : p)));
  };

  const xTicks = Array.from({ length: 6 }, (_, i) => x0 + ((x1 - x0) * i) / 5);
  const yTicks = Array.from({ length: 6 }, (_, i) => y0 + ((y1 - y0) * i) / 5);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full touch-none select-none"
      role="img"
      aria-label="广告投入与销售额散点图，可拖动数据点"
      onPointerMove={onMove}
      onPointerUp={() => setDrag(null)}
      onPointerLeave={() => setDrag(null)}
    >
      <rect
        x={PAD.l}
        y={PAD.t}
        width={W - PAD.l - PAD.r}
        height={H - PAD.t - PAD.b}
        fill="#F8FAFC"
        onPointerDown={(e) => {
          const d = toData(e);
          if (d) onAdd(d.x, d.y);
        }}
        style={{ cursor: "crosshair" }}
      />
      {xTicks.map((t) => (
        <g key={`x${t}`}>
          <line x1={sx(t)} x2={sx(t)} y1={PAD.t} y2={H - PAD.b} stroke="#E2E8F0" pointerEvents="none" />
          <text x={sx(t)} y={H - PAD.b + 16} textAnchor="middle" fontSize={11} fill="#64748B">
            {fmt(t, 1)}
          </text>
        </g>
      ))}
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} stroke="#E2E8F0" pointerEvents="none" />
          <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" fontSize={11} fill="#64748B">
            {fmt(t, 0)}
          </text>
        </g>
      ))}
      <text x={(W + PAD.l) / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="#334155">
        广告投入 x（万元）
      </text>
      <text x={14} y={(H - PAD.b) / 2} textAnchor="middle" fontSize={12} fill="#334155" transform={`rotate(-90 14 ${(H - PAD.b) / 2})`}>
        销售额 y（万元）
      </text>
      <g pointerEvents="none">
        {res ? (
          <>
            <line x1={sx(res.meanX)} x2={sx(res.meanX)} y1={PAD.t} y2={H - PAD.b} stroke="#94A3B8" strokeDasharray="4 4" />
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(res.meanY)} y2={sy(res.meanY)} stroke="#94A3B8" strokeDasharray="4 4" />
            <clipPath id="corr-clip">
              <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
            </clipPath>
            <line
              clipPath="url(#corr-clip)"
              x1={sx(x0)}
              y1={sy(res.intercept + res.slope * x0)}
              x2={sx(x1)}
              y2={sy(res.intercept + res.slope * x1)}
              stroke="#F97316"
              strokeWidth={2.5}
            />
            {showResiduals
              ? points.map((p, i) => (
                  <line key={`r${p.id}`} x1={sx(p.x)} x2={sx(p.x)} y1={sy(p.y)} y2={sy(res.fitted[i])} stroke="#DC2626" strokeWidth={1.5} strokeDasharray="3 2" />
                ))
              : null}
          </>
        ) : null}
      </g>
      {points.map((p) => (
        <circle
          key={p.id}
          cx={sx(p.x)}
          cy={sy(p.y)}
          r={drag?.id === p.id ? 9 : 7}
          fill="#2563EB"
          fillOpacity={0.85}
          stroke="#FFFFFF"
          strokeWidth={2}
          style={{ cursor: "grab" }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture?.(e.pointerId);
            setDrag({ id: p.id, domain: { x: [x0, x1], y: [y0, y1] } });
          }}
        />
      ))}
    </svg>
  );
}
