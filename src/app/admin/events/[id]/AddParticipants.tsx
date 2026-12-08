"use client";

import { useActionState, useEffect, useRef } from "react";
import { addParticipantsAction, type ActionState } from "../../actions";

export default function AddParticipants({ eventId }: { eventId: string }) {
  const action = addParticipantsAction.bind(null, eventId) as (s: ActionState, f: FormData) => Promise<ActionState>;
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) formRef.current?.reset(); }, [state]);

  return (
    <form ref={formRef} action={formAction} style={{ marginTop: 16 }}>
      <div className="field">
        <label htmlFor="names">Add participants <span className="hint">(one name per line, or separated by commas)</span></label>
        <textarea id="names" name="names" rows={4} placeholder={"Aarav\nPriya\nRahul"} required />
      </div>
      {state?.error && <div className="alert error" role="alert">{state.error}</div>}
      {state?.ok && state.message && <div className="alert ok" role="status">{state.message}</div>}
      <button type="submit" className="btn" disabled={pending}>{pending ? "Adding…" : "Add participants"}</button>
    </form>
  );
}
