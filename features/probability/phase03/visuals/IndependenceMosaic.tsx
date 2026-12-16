import { checkIndependence, formatProb } from "../utils/probability";

interface IndependenceMosaicProps {
  title: string;
  pA: number;
  pB: number;
  pAB: number;
}

const W = 260;
const H = 180;
const X0 = 20;
const Y0 = 30;

/**
 * 面积图（马赛克图）：单位正方形被竖线按 A / 非 A 分开，宽度分别是 P(A)、1−P(A)；
 * 每个竖条里，下方深色部分表示 B 发生，高度分别是 P(B|A) 和 P(B|非 A)。
 * 深色面积之和 = P(B)，深色面积在 A 竖条里的部分 = P(A∩B)。
 * 虚线是 P(B) 的高度：独立时，两个竖条里的深色高度都等于这条虚线。
 */
export function IndependenceMosaic({ title, pA, pB, pAB }: IndependenceMosaicProps) {
  const result = checkIndependence({ pA, pB, pAB });
  if (!result.valid || pA <= 0 || pA >= 1) {
    return (
      <svg viewBox={`0 0 ${W + 40} 80`} className="h-auto w-full" role="img" aria-label="参数不合法">
        <text x="10" y="40" fill="#B91C1C" fontSize="13">
          参数不合法：无法绘制面积图
        </text>
      </svg>
    );
  }

  const hA = pAB / pA; // P(B|A)
  const hNotA = (pB - pAB) / (1 - pA); // P(B|非A)
  const wA = pA * W;
  const yBase = Y0 + H;

  return (
    <svg
      viewBox={`0 0 ${W + 40} ${H + 116}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${title}：P(B|A)=${formatProb(hA, 4)}，P(B|非A)=${formatProb(hNotA, 4)}，P(B)=${formatProb(pB, 4)}`}
    >
      <text x={X0} y="18" fill="#0F172A" fontSize="13" fontWeight="700">
        {title}
      </text>

      {/* A 竖条 */}
      <rect x={X0} y={Y0} width={wA} height={H} fill="#FFEDD5" stroke="#94A3B8" />
      <rect x={X0} y={yBase - hA * H} width={wA} height={hA * H} fill="#EA580C" />
      {/* 非 A 竖条 */}
      <rect x={X0 + wA} y={Y0} width={W - wA} height={H} fill="#DBEAFE" stroke="#94A3B8" />
      <rect x={X0 + wA} y={yBase - hNotA * H} width={W - wA} height={hNotA * H} fill="#2563EB" />

      {/* P(B) 虚线 */}
      <line
        x1={X0 - 6}
        x2={X0 + W + 6}
        y1={yBase - pB * H}
        y2={yBase - pB * H}
        stroke="#0F172A"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />
      <text x={X0 + W + 8} y={yBase - pB * H + 4} fill="#0F172A" fontSize="11">
        P(B)
      </text>

      {/* 轴说明 */}
      <text x={X0 + wA / 2} y={yBase + 16} textAnchor="middle" fill="#9A3412" fontSize="11" fontWeight="600">
        A（宽 {formatProb(pA, 3)}）
      </text>
      <text x={X0 + wA + (W - wA) / 2} y={yBase + 16} textAnchor="middle" fill="#1D4ED8" fontSize="11" fontWeight="600">
        非 A（宽 {formatProb(1 - pA, 3)}）
      </text>
      <text x={X0} y={yBase + 36} fill="#9A3412" fontSize="12">
        A 内 B 的比例 P(B|A) = {formatProb(hA, 4)}
      </text>
      <text x={X0} y={yBase + 52} fill="#1D4ED8" fontSize="12">
        非 A 内 B 的比例 = {formatProb(hNotA, 4)}
      </text>
      <text x={X0} y={yBase + 68} fill="#0F172A" fontSize="12" fontWeight="700">
        {result.independent ? "两个比例相同 → 独立" : "两个比例不同 → 不独立"}
      </text>
    </svg>
  );
}
