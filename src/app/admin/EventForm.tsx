"use client";

import { startTransition, useActionState } from "react";
import { createEventAction, updateEventAction, type ActionState } from "./actions";

type Existing = { id: string; name: string; budget_inr: number; budget_min_inr: number | null; exchange_date: string };

export default function EventForm({ event }: { event?: Existing }) {
  const action = event
    ? (updateEventAction.bind(null, event.id) as (s: ActionState, f: FormData) => Promise<ActionState>)
    : createEventAction;
  const [state, formAction, pending] = useActionState(action, null);
  const idp = event ? "edit" : "new";

  return (
    // Submitting through onSubmit (not the form's action prop) stops React from clearing
    // the fields after the action, so a validation error doesn't wipe what was typed.
    <form onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      startTransition(() => formAction(fd));
    }}>
      <div className="grid-3">
        <div className="field">
          <label htmlFor={`${idp}-name`}>Event name</label>
          <input id={`${idp}-name`} name="name" type="text" maxLength={100} required
            defaultValue={event?.name} placeholder="Team Secret Santa 2026" />
        </div>
        <fieldset className="field budget-field">
          <legend>Budget (₹)</legend>
          <div className="budget-range">
            <input id={`${idp}-budget-min`} name="budgetMin" type="number" min={0} max={999999} step={1}
              defaultValue={event?.budget_min_inr ?? ""} placeholder="Min" inputMode="numeric"
              aria-label="Minimum budget in rupees (optional)" aria-describedby={`${idp}-budget-hint`} />
            <span aria-hidden="true">to</span>
            <input id={`${idp}-budget`} name="budget" type="number" min={1} max={1000000} step={1} required
              defaultValue={event?.budget_inr ?? 500} inputMode="numeric"
              aria-label="Maximum budget in rupees" aria-describedby={`${idp}-budget-hint`} />
          </div>
          <small id={`${idp}-budget-hint`} className="muted">Min is optional: e.g. 500 to 1000, or leave it empty for &quot;up to&quot;.</small>
        </fieldset>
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
