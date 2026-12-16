export function VennUnionIntersect() {
  return (
    <svg viewBox="0 0 640 240" className="h-auto w-full" role="img" aria-label="事件并集与交集韦恩图">
      <g>
        <text x="160" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
          A ∪ B（至少发生一个）
        </text>
        <ellipse cx="130" cy="130" rx="70" ry="55" fill="#BFDBFE" stroke="#2563EB" strokeWidth="2" />
        <ellipse cx="190" cy="130" rx="70" ry="55" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="2" opacity="0.85" />
        <text x="105" y="135" fill="#1E3A8A" fontSize="14" fontWeight="600">
          A
        </text>
        <text x="205" y="135" fill="#312E81" fontSize="14" fontWeight="600">
          B
        </text>
      </g>
      <g>
        <text x="480" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
          A ∩ B（同时发生）
        </text>
        <ellipse cx="450" cy="130" rx="70" ry="55" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
        <ellipse cx="510" cy="130" rx="70" ry="55" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
        <path
          d="M480 85 C500 95 500 165 480 175 C460 165 460 95 480 85"
          fill="#2563EB"
          opacity="0.75"
        />
        <text x="430" y="135" fill="#64748B" fontSize="14" fontWeight="600">
          A
        </text>
        <text x="520" y="135" fill="#64748B" fontSize="14" fontWeight="600">
          B
        </text>
      </g>
    </svg>
  );
}
