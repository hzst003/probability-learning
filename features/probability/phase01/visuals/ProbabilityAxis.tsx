export function ProbabilityAxis() {
  return (
    <svg viewBox="0 0 640 180" className="h-auto w-full" role="img" aria-label="概率数轴 0 到 1">
      <text x="320" y="30" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
        概率落在 0 到 1 之间
      </text>
      <line x1="60" y1="90" x2="580" y2="90" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="90" r="8" fill="#64748B" />
      <circle cx="580" cy="90" r="8" fill="#2563EB" />
      <circle cx="320" cy="90" r="7" fill="#7C3AED" />

      <text x="60" y="120" textAnchor="middle" fill="#475569" fontSize="13" fontWeight="600">
        0
      </text>
      <text x="60" y="140" textAnchor="middle" fill="#94A3B8" fontSize="11">
        不可能
      </text>
      <text x="320" y="120" textAnchor="middle" fill="#5B21B6" fontSize="13" fontWeight="600">
        0.5
      </text>
      <text x="320" y="140" textAnchor="middle" fill="#94A3B8" fontSize="11">
        例如公平硬币正面
      </text>
      <text x="580" y="120" textAnchor="middle" fill="#1D4ED8" fontSize="13" fontWeight="600">
        1
      </text>
      <text x="580" y="140" textAnchor="middle" fill="#94A3B8" fontSize="11">
        必然
      </text>
    </svg>
  );
}
