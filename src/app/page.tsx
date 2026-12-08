import Holly from "@/components/Holly";

const HOW = [
  { icon: "🔗", title: "Open your link", text: "Your organiser sends you a personal link on Teams." },
  { icon: "📝", title: "Make a wishlist", text: "Drop a few hints so your Santa gets it right." },
  { icon: "🎁", title: "Reveal & shop", text: "Unwrap your match and find a gift within budget." },
];

export default function Home() {
  return (
    <>
      <header className="hero">
        <span className="ornament" aria-hidden="true">🎁</span>
        <div className="eyebrow">Office edition</div>
        <h1>Secret Santa</h1>
        <p className="sub">Ho ho ho! The elves are busy wrapping.</p>
      </header>
      <div className="card accent-gold">
        <Holly />
        <h2 className="center">How it works</h2>
        <ul className="wish-list stagger" style={{ marginTop: 12 }}>
          {HOW.map((h, i) => (
            <li key={h.title} className="wish-item">
              <span className="wish-num" aria-hidden="true">{i + 1}</span>
              <div className="title">{h.icon} {h.title}</div>
              <p className="note">{h.text}</p>
            </li>
          ))}
        </ul>
        <p className="muted small center" style={{ marginTop: 16, marginBottom: 0 }}>
          Each link is unique to you, so please don&apos;t share it.
        </p>
      </div>
    </>
  );
}
