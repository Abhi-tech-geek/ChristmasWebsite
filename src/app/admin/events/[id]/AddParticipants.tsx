"use client";

import { useActionState, useEffect, useRef } from "react";
import { addParticipantsAction, type ActionState } from "../../actions";
import { useToast } from "@/components/Toast";

export default function AddParticipants({ eventId }: { eventId: string }) {
  const action = addParticipantsAction.bind(null, eventId) as (s: ActionState, f: FormData) => Promise<ActionState>;
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useToast();
  useEffect(() => {
    if (state?.ok) { formRef.current?.reset(); toast(state.message ?? "Added."); }
  }, [state, toast]);

  return (
    <form ref={formRef} action={formAction} style={{ marginTop: 16 }}>
      <div className="field">
        <label htmlFor="names">Add participants <span className="hint">(one name per line, or separated by commas)</span></label>
        <textarea id="names" name="names" rows={4} placeholder={"Aarav\nPriya S\nRahul"} required aria-describedby="names-privacy" />
        <p id="names-privacy" className="muted small" style={{ margin: "6px 0 0" }}>
          🔒 Names only, please: no emails or phone numbers. First names or nicknames are perfect.
        </p>
      </div>
      {state?.error && <div className="alert error" role="alert">{state.error}</div>}
      <button type="submit" className="btn" disabled={pending}>{pending ? "Adding…" : "+ Add participants"}</button>
    </form>
  );
}
