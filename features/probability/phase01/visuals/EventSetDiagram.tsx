export function EventSetDiagram() {
  return (
    <svg viewBox="0 0 640 260" className="h-auto w-full" role="img" aria-label="掷骰子事件集合图">
      <rect x="40" y="40" width="560" height="180" rx="18" fill="#F8FAFC" stroke="#CBD5E1" />
      <text x="60" y="68" fill="#64748B" fontSize="13">
        Ω = {"{1,2,3,4,5,6}"}
      </text>

      <ellipse cx="230" cy="145" rx="110" ry="70" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
      <text x="230" y="110" textAnchor="middle" fill="#1D4ED8" fontSize="14" fontWeight="600">
        A：偶数
      </text>
      <text x="230" y="150" textAnchor="middle" fill="#334155" fontSize="13">
        {"{2,4,6}"}
      </text>

      <ellipse cx="400" cy="145" rx="110" ry="70" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
      <text x="400" y="110" textAnchor="middle" fill="#6D28D9" fontSize="14" fontWeight="600">
        B：大于 3
      </text>
      <text x="400" y="150" textAnchor="middle" fill="#334155" fontSize="13">
        {"{4,5,6}"}
      </text>

      <text x="320" y="168" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="600">
        A∩B={"{4,6}"}
      </text>
    </svg>
  );
}
