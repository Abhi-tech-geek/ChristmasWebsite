"use client";

import { useEffect, useState } from "react";
import { isSnowOn, isSoundOn, PREFS_EVENT, playDing, setSnowOn, setSoundOn } from "@/lib/sound";

/** Small floating switches for the snowfall and the sound effects. Choices are remembered on this device. */
export default function AmbientControls() {
  const [prefs, setPrefs] = useState<{ snow: boolean; sound: boolean } | null>(null);

  useEffect(() => {
    const sync = () => setPrefs({ snow: isSnowOn(), sound: isSoundOn() });
    sync();
    window.addEventListener(PREFS_EVENT, sync);
    return () => window.removeEventListener(PREFS_EVENT, sync);
  }, []);

  // Rendered only after reading the saved choice, so the buttons never flash the wrong state.
  if (!prefs) return null;

  return (
    <div className="ambient" role="group" aria-label="Effects">
      <button type="button" className="ambient-btn" aria-pressed={prefs.snow}
        title={prefs.snow ? "Turn snowfall off" : "Turn snowfall on"}
        aria-label="Snowfall"
        onClick={() => setSnowOn(!prefs.snow)}>
        <span aria-hidden="true">❄️</span>
        {!prefs.snow && <span className="off-slash" aria-hidden="true" />}
      </button>
      <button type="button" className="ambient-btn" aria-pressed={prefs.sound}
        title={prefs.sound ? "Mute sounds" : "Turn sounds on"}
        aria-label="Sound effects"
        onClick={() => {
          setSoundOn(!prefs.sound);
          if (!prefs.sound) playDing(); // a tiny preview when switching sound on
        }}>
        <span aria-hidden="true">{prefs.sound ? "🔔" : "🔕"}</span>
      </button>
    </div>
  );
}
