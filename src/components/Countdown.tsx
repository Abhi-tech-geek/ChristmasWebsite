"use client";

import { useEffect, useState } from "react";

/** "12 days to go" until the exchange date (computed in the viewer's local time). */
export default function Countdown({ date }: { date: string }) {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const calc = () => {
      const [y, m, d] = date.split("-").map(Number);
      const target = new Date(y, m - 1, d).getTime();
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      setDays(Math.round((target - today) / 86_400_000));
    };
    calc();
    const id = setInterval(calc, 60_000);
    return () => clearInterval(id);
  }, [date]);

  if (days === null) return null;
  let text: React.ReactNode;
  if (days > 1) text = <><span className="num">{days}</span> days to go</>;
  else if (days === 1) text = <>Exchange is <strong>tomorrow!</strong></>;
  else if (days === 0) text = <>Today&apos;s the day! 🎁</>;
  else text = <>Exchange done. Hope you loved it!</>;

  return (
    <span className="pill glass gold countdown">
      <span aria-hidden="true">⏳</span> {text}
    </span>
  );
}
