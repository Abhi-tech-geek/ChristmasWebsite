"use client";

import { useActionState } from "react";
import { createEventAction, updateEventAction, type ActionState } from "./actions";

type Existing = { id: string; name: string; budget_inr: number; exchange_date: string };

export default function EventForm({ event }: { event?: Existing }) {
  const action = event
    ? (updateEventAction.bind(null, event.id) as (s: ActionState, f: FormData) => Promise<ActionState>)
    : createEventAction;
  const [state, formAction, pending] = useActionState(action, null);
  const idp = event ? "edit" : "new";

  return (
    <form action={formAction}>
      <div className="grid-3">
        <div className="field">
          <label htmlFor={`${idp}-name`}>Event name</label>
          <input id={`${idp}-name`} name="name" type="text" maxLength={100} required
            defaultValue={event?.name} placeholder="Team Secret Santa 2026" />
        </div>
        <div className="field">
          <label htmlFor={`${idp}-budget`}>Budget (₹)</label>
          <input id={`${idp}-budget`} name="budget" type="number" min={1} max={1000000} step={1} required
            defaultValue={event?.budget_inr ?? 500} inputMode="numeric" />
        </div>
        <div className="field">
          <label htmlFor={`${idp}-date`}>Exchange date</label>
          <input id={`${idp}-date`} name="date" type="date" required defaultValue={event?.exchange_date} />
        </div>
      </div>
      {state?.error && <div className="alert error" role="alert">{state.error}</div>}
      {state?.ok && state.message && <div className="alert ok" role="status">{state.message}</div>}
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Saving…" : event ? "Save changes" : "Create event"}
      </button>
    </form>
  );
}
