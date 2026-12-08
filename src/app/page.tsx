export default function Home() {
  return (
    <>
      <header className="hero">
        <span className="ornament" aria-hidden="true">🎁</span>
        <h1>Secret Santa</h1>
        <p className="sub">Ho ho ho! The elves are busy.</p>
      </header>
      <div className="card gold center">
        <p>Looking for your match? Open the personal link your organiser sent you on Teams.</p>
        <p className="muted small">Each link is unique to you, so please don&apos;t share it.</p>
      </div>
    </>
  );
}
