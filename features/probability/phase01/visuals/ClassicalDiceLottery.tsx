export function ClassicalDiceLottery() {
  const faces = [1, 2, 3, 4, 5, 6];
  return (
    <svg viewBox="0 0 640 240" className="h-auto w-full" role="img" aria-label="古典概型骰子与抽奖示意">
      <text x="320" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
        古典概型：有限且等可能的基本事件
      </text>
      {faces.map((n, i) => (
        <g key={n}>
          <rect
            x={40 + i * 70}
            y="60"
            width="56"
            height="56"
            rx="10"
            fill={n % 2 === 0 ? "#DBEAFE" : "#F8FAFC"}
            stroke="#2563EB"
          />
          <text x={68 + i * 70} y="95" textAnchor="middle" fill="#0F172A" fontSize="18" fontWeight="700">
            {n}
          </text>
        </g>
      ))}
      <text x="250" y="145" textAnchor="middle" fill="#64748B" fontSize="12">
        骰子 6 面，每面机会相同
      </text>

      {Array.from({ length: 10 }, (_, i) => (
        <g key={`card-${i}`}>
          <rect
            x={40 + i * 56}
            y="165"
            width="48"
            height="48"
            rx="8"
            fill="#EEF2FF"
            stroke="#7C3AED"
          />
          <text
            x={64 + i * 56}
            y="195"
            textAnchor="middle"
            fill="#5B21B6"
            fontSize="14"
            fontWeight="600"
          >
            {i + 1}
          </text>
        </g>
      ))}
      <text x="320" y="230" textAnchor="middle" fill="#64748B" fontSize="12">
        抽奖箱 10 张同规格号码卡，每张被抽到的机会相同
      </text>
    </svg>
  );
}
