export function SampleSpaceTree() {
  return (
    <svg viewBox="0 0 640 260" className="h-auto w-full" role="img" aria-label="抛两枚硬币的样本空间树状图">
      <text x="320" y="28" textAnchor="middle" fill="#0F172A" fontSize="15" fontWeight="600">
        抛两枚硬币：样本空间树状图
      </text>
      <circle cx="320" cy="70" r="22" fill="#2563EB" />
      <text x="320" y="75" textAnchor="middle" fill="white" fontSize="12">
        开始
      </text>

      <path d="M320 92 L220 130" stroke="#94A3B8" strokeWidth="2" fill="none" />
      <path d="M320 92 L420 130" stroke="#94A3B8" strokeWidth="2" fill="none" />

      <circle cx="220" cy="150" r="20" fill="#818CF8" />
      <text x="220" y="155" textAnchor="middle" fill="white" fontSize="12">
        H
      </text>
      <circle cx="420" cy="150" r="20" fill="#818CF8" />
      <text x="420" y="155" textAnchor="middle" fill="white" fontSize="12">
        T
      </text>

      <path d="M220 170 L160 205" stroke="#94A3B8" strokeWidth="2" fill="none" />
      <path d="M220 170 L280 205" stroke="#94A3B8" strokeWidth="2" fill="none" />
      <path d="M420 170 L360 205" stroke="#94A3B8" strokeWidth="2" fill="none" />
      <path d="M420 170 L480 205" stroke="#94A3B8" strokeWidth="2" fill="none" />

      {[
        { x: 160, label: "HH" },
        { x: 280, label: "HT" },
        { x: 360, label: "TH" },
        { x: 480, label: "TT" },
      ].map((node) => (
        <g key={node.label}>
          <rect x={node.x - 24} y="210" width="48" height="28" rx="8" fill="#EFF6FF" stroke="#93C5FD" />
          <text x={node.x} y="229" textAnchor="middle" fill="#1D4ED8" fontSize="13" fontWeight="600">
            {node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
