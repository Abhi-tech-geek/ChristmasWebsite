"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);
  return (
    <form action={formAction}>
      <div className="field">
        <label htmlFor="password">Admin password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
      </div>
      {state?.error && <div className="alert error" role="alert"><span aria-hidden="true">⚠️</span><span>{state.error}</span></div>}
      <button type="submit" className="btn red" style={{ width: "100%" }} disabled={pending}>{pending ? "Checking…" : "Enter the workshop →"}</button>
    </form>
  );
}
