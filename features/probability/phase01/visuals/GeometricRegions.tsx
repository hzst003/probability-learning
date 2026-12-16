export function GeometricRegions() {
  return (
    <svg viewBox="0 0 640 260" className="h-auto w-full" role="img" aria-label="几何概型线段矩形圆形示意">
      <text x="110" y="28" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="600">
        长度型
      </text>
      <line x1="30" y1="70" x2="190" y2="70" stroke="#94A3B8" strokeWidth="8" strokeLinecap="round" />
      <line x1="30" y1="70" x2="110" y2="70" stroke="#2563EB" strokeWidth="8" strokeLinecap="round" />
      <text x="110" y="100" textAnchor="middle" fill="#64748B" fontSize="11">
        有利长度 / 总长度
      </text>

      <text x="320" y="28" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="600">
        面积型（矩形）
      </text>
      <rect x="250" y="45" width="140" height="90" rx="8" fill="#DBEAFE" stroke="#2563EB" />
      <rect x="250" y="45" width="70" height="90" rx="8" fill="#60A5FA" opacity="0.8" />
      <text x="320" y="155" textAnchor="middle" fill="#64748B" fontSize="11">
        有利面积 / 总面积
      </text>

      <text x="520" y="28" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="600">
        面积型（圆）
      </text>
      <circle cx="520" cy="95" r="50" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
      <circle cx="520" cy="95" r="28" fill="#A78BFA" opacity="0.85" />
      <text x="520" y="170" textAnchor="middle" fill="#64748B" fontSize="11">
        靶心区域 / 全盘
      </text>

      <text x="320" y="210" textAnchor="middle" fill="#334155" fontSize="13">
        公交车等待：总区间 10 分钟，等待 ≤ 5 分钟对应一半长度
      </text>
      <line x1="120" y1="230" x2="520" y2="230" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
      <line x1="120" y1="230" x2="320" y2="230" stroke="#10B981" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
