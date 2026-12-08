const COLORS = ["#ff4d5e", "#f4c95d", "#4cc977", "#5eb3ff", "#ff9a3c"];
const COUNT = 22;

/** Decorative string of twinkling fairy lights along the top of the page (pure CSS). */
export default function Garland() {
  const bulbs = Array.from({ length: COUNT }, (_, i) => {
    const t = i / (COUNT - 1);
    // Bulbs hang on a gentle wave matching the wire below.
    const y = 10 + Math.sin(t * Math.PI * 4) * 6 + 6;
    return {
      "--c": COLORS[i % COLORS.length],
      "--y": `${y.toFixed(1)}px`,
      "--d": `${(1.8 + ((i * 7) % 5) * 0.35).toFixed(2)}s`,
      "--delay": `${((i * 0.37) % 2).toFixed(2)}s`,
    } as React.CSSProperties;
  });
  return (
    <div className="garland" aria-hidden="true">
      <svg className="wire" viewBox="0 0 1000 30" preserveAspectRatio="none">
        <path d="M0 10 Q 62.5 26 125 10 T 250 10 T 375 10 T 500 10 T 625 10 T 750 10 T 875 10 T 1000 10"
          fill="none" stroke="#2c3a2a" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <ul>{bulbs.map((style, i) => <li key={i} style={style} />)}</ul>
    </div>
  );
}
