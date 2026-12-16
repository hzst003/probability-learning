export function FrequencyTrendChart() {
  const points = [
    [40, 140],
    [120, 70],
    [200, 110],
    [280, 85],
    [360, 95],
    [440, 88],
    [520, 92],
    [600, 90],
  ] as const;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]} ${p[1]}`).join(" ");

  return (
    <svg viewBox="0 0 640 200" className="h-auto w-full" role="img" aria-label="频率随试验次数变化折线图">
      <text x="320" y="24" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="600">
        正面频率随抛掷次数增加逐渐稳定
      </text>
      <line x1="40" y1="160" x2="620" y2="160" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="40" y1="40" x2="40" y2="160" stroke="#CBD5E1" strokeWidth="2" />
      <line
        x1="40"
        y1="90"
        x2="620"
        y2="90"
        stroke="#A78BFA"
        strokeWidth="2"
        strokeDasharray="6 6"
      />
      <text x="625" y="94" fill="#7C3AED" fontSize="11">
        0.5
      </text>
      <path d={path} fill="none" stroke="#2563EB" strokeWidth="3" />
      {points.map((p) => (
        <circle key={`${p[0]}-${p[1]}`} cx={p[0]} cy={p[1]} r="4" fill="#1D4ED8" />
      ))}
      <text x="40" y="180" fill="#94A3B8" fontSize="11">
        次数少
      </text>
      <text x="560" y="180" fill="#94A3B8" fontSize="11">
        次数多（→10000）
      </text>
    </svg>
  );
}
