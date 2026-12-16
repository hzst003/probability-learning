/** 共用电源示意图：电源是两台机器的共同原因 */
export function SharedPowerFigure() {
  return (
    <svg
      viewBox="0 0 640 260"
      className="h-auto w-full min-w-[520px]"
      role="img"
      aria-label="共用电源示意图：电源故障使两台机器同时停机"
    >
      <defs>
        <marker id="sp-arrow" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
          <path d="M0 0 L10 4 L0 8 z" fill="#EA580C" />
        </marker>
      </defs>

      <rect x="40" y="90" width="150" height="70" rx="12" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2" />
      <text x="115" y="120" textAnchor="middle" fill="#9A3412" fontSize="15" fontWeight="700">
        共用电源
      </text>
      <text x="115" y="142" textAnchor="middle" fill="#9A3412" fontSize="12">
        故障 100 天 / 10000 天
      </text>

      <line x1="190" y1="110" x2="320" y2="60" stroke="#EA580C" strokeWidth="2" markerEnd="url(#sp-arrow)" />
      <line x1="190" y1="140" x2="320" y2="190" stroke="#EA580C" strokeWidth="2" markerEnd="url(#sp-arrow)" />
      <text x="235" y="78" fill="#9A3412" fontSize="12" textAnchor="middle">
        断电 → 同时停机
      </text>

      <rect x="325" y="30" width="130" height="60" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
      <text x="390" y="56" textAnchor="middle" fill="#1E3A8A" fontSize="14" fontWeight="700">
        机器 A
      </text>
      <text x="390" y="76" textAnchor="middle" fill="#1E3A8A" fontSize="12">
        故障 200 天（2%）
      </text>

      <rect x="325" y="160" width="130" height="60" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
      <text x="390" y="186" textAnchor="middle" fill="#1E3A8A" fontSize="14" fontWeight="700">
        机器 B
      </text>
      <text x="390" y="206" textAnchor="middle" fill="#1E3A8A" fontSize="12">
        故障 300 天（3%）
      </text>

      <rect x="480" y="60" width="150" height="140" rx="12" fill="#F0FDF4" stroke="#16A34A" strokeWidth="1.5" />
      <text x="490" y="84" fill="#166534" fontSize="12" fontWeight="700">
        用表 3 的数据计算
      </text>
      <text x="490" y="106" fill="#14532D" fontSize="12">
        P(A∩B) = 100÷10000
      </text>
      <text x="490" y="124" fill="#14532D" fontSize="12">
        = 0.01
      </text>
      <text x="490" y="146" fill="#14532D" fontSize="12">
        P(A)P(B) = 0.0006
      </text>
      <text x="490" y="168" fill="#14532D" fontSize="12">
        P(B|A) = 0.5 ≠ 0.03
      </text>
      <text x="490" y="188" fill="#9A3412" fontSize="12" fontWeight="700">
        → 不独立
      </text>
    </svg>
  );
}
