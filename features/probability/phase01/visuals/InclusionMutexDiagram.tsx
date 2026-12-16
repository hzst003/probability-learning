export function InclusionMutexDiagram() {
  return (
    <svg viewBox="0 0 640 250" className="h-auto w-full" role="img" aria-label="包含关系与互斥关系对比图">
      <g>
        <text x="160" y="30" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
          包含：A ⊆ B
        </text>
        <ellipse cx="160" cy="130" rx="110" ry="75" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
        <ellipse cx="160" cy="135" rx="55" ry="40" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="2" />
        <text x="160" y="100" textAnchor="middle" fill="#1E40AF" fontSize="13">
          B
        </text>
        <text x="160" y="140" textAnchor="middle" fill="#1E3A8A" fontSize="13" fontWeight="600">
          A
        </text>
      </g>
      <g>
        <text x="480" y="30" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
          互斥：A ∩ B = ∅
        </text>
        <ellipse cx="430" cy="130" rx="70" ry="55" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
        <ellipse cx="540" cy="130" rx="70" ry="55" fill="#FBCFE8" stroke="#DB2777" strokeWidth="2" />
        <text x="430" y="135" textAnchor="middle" fill="#92400E" fontSize="16" fontWeight="600">
          2
        </text>
        <text x="540" y="135" textAnchor="middle" fill="#9D174D" fontSize="16" fontWeight="600">
          4
        </text>
        <text x="480" y="210" textAnchor="middle" fill="#64748B" fontSize="12">
          两圆不相交，不能同时发生
        </text>
      </g>
    </svg>
  );
}
