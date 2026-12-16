export function ComplementDiagram() {
  return (
    <svg viewBox="0 0 640 240" className="h-auto w-full" role="img" aria-label="对立事件集合图">
      <rect x="60" y="40" width="520" height="160" rx="18" fill="#EEF2FF" stroke="#C7D2FE" />
      <text x="80" y="68" fill="#4338CA" fontSize="13" fontWeight="600">
        Ω（样本空间）
      </text>
      <ellipse cx="250" cy="130" rx="100" ry="60" fill="#2563EB" />
      <text x="250" y="125" textAnchor="middle" fill="white" fontSize="18" fontWeight="700">
        A
      </text>
      <text x="250" y="148" textAnchor="middle" fill="#DBEAFE" fontSize="12">
        合格
      </text>
      <text x="430" y="125" textAnchor="middle" fill="#312E81" fontSize="18" fontWeight="700">
        Ā
      </text>
      <text x="430" y="148" textAnchor="middle" fill="#6366F1" fontSize="12">
        不合格
      </text>
      <text x="320" y="220" textAnchor="middle" fill="#64748B" fontSize="13">
        A 与 Ā 互不重叠，合起来恰好铺满 Ω
      </text>
    </svg>
  );
}
