"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card red center">
      <h1>Oops, the sleigh hit a bump 🛷</h1>
      <p>Something went wrong. Please try again.</p>
      <button type="button" className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
