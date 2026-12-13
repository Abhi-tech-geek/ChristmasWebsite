import type { Leaderboard as LeaderboardData } from "@/lib/party";

/** "Super sleuths": everyone who guessed their Santa correctly. */
export default function Leaderboard({ data, highlight }: { data: LeaderboardData; highlight?: string }) {
  const { correct, guessed, total } = data;
  return (
    <div className="leaderboard">
      <h3>🏆 Super sleuths</h3>
      <p className="muted small" style={{ marginTop: 0 }}>
        {correct.length} of {total} guessed their Santa right · {guessed} made a guess
      </p>
      {correct.length ? (
        <ul className="sleuths stagger">
          {correct.map((name) => (
            <li key={name} className={name === highlight ? "me" : ""}>
              <span aria-hidden="true">🕵️</span> {name}
              {name === highlight && <span className="sr-only"> (you)</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Nobody guessed right this time. The Santas kept their secret well! 🤫</p>
      )}
    </div>
  );
}
