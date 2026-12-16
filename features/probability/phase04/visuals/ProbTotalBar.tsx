import { DEFAULT_SALES_PROBS, SALES_COUNT_VALUES, fmt } from "../utils/random";

const COLORS = ["#93C5FD", "#60A5FA", "#3B82F6", "#2563EB", "#1D4ED8"];

/** 把“总概率 1”画成一整条横条，再按各取值的概率切成几段 */
export function ProbTotalBar() {
  const probs = DEFAULT_SALES_PROBS;
  const total = probs.reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-3">
      <div
        className="flex h-14 w-full overflow-hidden rounded-xl border border-[#CBD5E1]"
        role="img"
        aria-label="整条横条代表总概率 1，被分成五段"
      >
        {probs.map((p, i) => (
          <div
            key={i}
            style={{ width: `${p * 100}%`, backgroundColor: COLORS[i] }}
            className="flex flex-col items-center justify-center text-xs font-semibold text-white"
          >
            <span>X={SALES_COUNT_VALUES[i]}</span>
            <span>{fmt(p, 2)}</span>
          </div>
        ))}
      </div>
      <p className="text-sm leading-7 text-[#334155]">
        整条横条 = 所有可能结果的总概率。把它切成 5 段后，各段合起来仍是一整条：
        {probs.map((p) => fmt(p, 2)).join(" + ")} = <strong className="text-[#166534]">{fmt(total, 2)}</strong>。
      </p>
    </div>
  );
}
