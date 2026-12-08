"use client";

import { useState } from "react";

/** Generates a random APP_SECRET in the browser (never sent anywhere). */
export default function SecretGenerator() {
  const [secret, setSecret] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    setSecret(b64);
    setCopied(false);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(secret); setCopied(true); } catch { /* user can select manually */ }
  };

  return (
    <div className="field" style={{ marginTop: 16 }}>
      <label htmlFor="gen-secret">APP_SECRET generator <span className="hint">(made in your browser, never sent anywhere)</span></label>
      <div className="row">
        <input id="gen-secret" type="text" readOnly value={secret} placeholder="Click Generate" onFocus={(e) => e.currentTarget.select()}
          style={{ flex: "1 1 260px", fontFamily: "ui-monospace, Consolas, monospace", fontSize: 14 }} />
        <button type="button" className="btn small" onClick={generate}>🎲 Generate</button>
        {secret && <button type="button" className="btn ghost small" onClick={copy}>{copied ? "✓ Copied" : "Copy"}</button>}
      </div>
    </div>
  );
}
