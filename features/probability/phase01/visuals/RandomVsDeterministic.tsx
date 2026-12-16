export function RandomVsDeterministic() {
  return (
    <svg viewBox="0 0 640 220" className="h-auto w-full" role="img" aria-label="确定性现象与随机现象对比图">
      <rect x="20" y="30" width="280" height="160" rx="16" fill="#EEF2FF" stroke="#C7D2FE" />
      <text x="160" y="58" textAnchor="middle" fill="#4338CA" fontSize="16" fontWeight="600">
        确定性现象
      </text>
      <circle cx="100" cy="120" r="28" fill="#818CF8" />
      <path d="M140 120 H220" stroke="#4F46E5" strokeWidth="3" />
      <polygon points="220,112 236,120 220,128" fill="#4F46E5" />
      <rect x="244" y="100" width="36" height="40" rx="6" fill="#4F46E5" />
      <text x="160" y="175" textAnchor="middle" fill="#64748B" fontSize="12">
        输入确定 → 结果唯一
      </text>

      <rect x="340" y="30" width="280" height="160" rx="16" fill="#EFF6FF" stroke="#BFDBFE" />
      <text x="480" y="58" textAnchor="middle" fill="#1D4ED8" fontSize="16" fontWeight="600">
        随机现象
      </text>
      <circle cx="400" cy="120" r="28" fill="#60A5FA" />
      <path d="M440 120 H500" stroke="#2563EB" strokeWidth="3" />
      <polygon points="500,112 516,120 500,128" fill="#2563EB" />
      <circle cx="548" cy="100" r="16" fill="#93C5FD" />
      <circle cx="576" cy="130" r="16" fill="#3B82F6" />
      <text x="548" y="105" textAnchor="middle" fill="#1E3A8A" fontSize="11">
        正
      </text>
      <text x="576" y="135" textAnchor="middle" fill="white" fontSize="11">
        反
      </text>
      <text x="480" y="175" textAnchor="middle" fill="#64748B" fontSize="12">
        条件相同 → 结果事先不定
      </text>
    </svg>
  );
}
