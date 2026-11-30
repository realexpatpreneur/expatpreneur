"use client";

import { useRef, useState } from "react";

// A long form in steps, shown as tabs. Every step stays in the page, only
// hidden, so what was typed in one is kept while another is open and all
// of it is sent together. The event form and the live session form share
// this, so every staged form in the app looks and behaves the same.
export type Step = { key: string; label: string; title?: string; sub?: string; body: React.ReactNode };

export function StagedForm({
  action,
  steps,
  error,
  pending,
  submit,
  submitting = "Saving",
  saveAnyStep = false,
  label = "Form steps",
  hidden,
}: {
  action: (formData: FormData) => void;
  steps: Step[];
  error?: string;
  pending: boolean;
  submit: string;
  submitting?: string;
  // On an edit, saving is offered on every step.
  saveAnyStep?: boolean;
  label?: string;
  hidden?: React.ReactNode;
}) {
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const last = step === steps.length - 1;
  const at = (key: string) => steps.findIndex((s) => s.key === key);

  const go = (i: number) => {
    setStep(i);
    const top = formRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const firstGap = (root: ParentNode | null | undefined) =>
    root?.querySelector<HTMLInputElement>("input:invalid, select:invalid, textarea:invalid") ?? null;

  // Opens the step a field is on, then points at the field.
  const showGap = (field: HTMLInputElement) => {
    const key = field.closest<HTMLElement>("[data-step]")?.dataset.step ?? "";
    const i = at(key);
    if (i >= 0 && i !== step) setStep(i);
    requestAnimationFrame(() => {
      field.focus();
      field.reportValidity();
    });
  };

  const next = () => {
    const here = formRef.current?.querySelector(`[data-step="${steps[step].key}"]`);
    const gap = firstGap(here);
    if (gap) return showGap(gap);
    go(step + 1);
  };

  return (
    <form
      action={action}
      className="evform"
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        const gap = firstGap(e.currentTarget);
        if (gap) {
          e.preventDefault();
          showGap(gap);
        }
      }}
    >
      {error ? <div className="flag hold">{error}</div> : null}
      {hidden}

      <div className="evf-tabs" role="tablist" aria-label={label}>
        {steps.map((s, i) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            id={`evf-tab-${s.key}`}
            aria-selected={i === step}
            aria-controls={`evf-step-${s.key}`}
            className={`evf-tab${i === step ? " on" : ""}${i < step ? " past" : ""}`}
            onClick={() => go(i)}
          >
            <i>{i + 1}</i>
            {s.label}
          </button>
        ))}
      </div>

      {steps.map((s, i) => (
        <section className="evf-sec" key={s.key} {...stepProps(s.key, i !== step)}>
          <h3 className="evf-title">{s.title ?? s.label}</h3>
          {s.sub ? <p className="evf-sub">{s.sub}</p> : null}
          <div className="evf-body">{s.body}</div>
        </section>
      ))}

      <div className="evf-foot">
        {step > 0 ? (
          <button className="btn btn-ghost" type="button" onClick={() => go(step - 1)}>
            Back
          </button>
        ) : null}
        <span className="evf-count">
          Step {step + 1} of {steps.length}
        </span>
        {!last ? (
          <button className={`btn ${saveAnyStep ? "btn-ghost" : "btn-primary"}`} type="button" onClick={next}>
            Next
          </button>
        ) : null}
        {last || saveAnyStep ? (
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? submitting : submit}
          </button>
        ) : null}
      </div>
    </form>
  );
}

// What a step's section carries: its name, so a field can be traced back to
// it, and whether it is hidden.
export function stepProps(key: string, hidden: boolean) {
  return {
    "data-step": key,
    id: `evf-step-${key}`,
    role: "tabpanel",
    "aria-labelledby": `evf-tab-${key}`,
    hidden,
  };
}

// A choice shown as a card, with its own dot for the selected one.
export function Choice({
  name,
  value,
  label,
  note,
  defaultChecked,
  checked,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  note?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: () => void;
}) {
  return (
    <label className="evf-opt">
      <input
        type="radio"
        name={name}
        value={value}
        {...(checked === undefined ? { defaultChecked } : { checked, onChange })}
      />
      <b>{label}</b>
      {note ? <small>{note}</small> : null}
    </label>
  );
}

// A yes or no setting, as a switch on a row of a list.
export function Toggle({
  name,
  label,
  note,
  defaultChecked,
}: {
  name: string;
  label: string;
  note?: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="evf-toggle">
      <span>
        <b>{label}</b>
        {note ? <small>{note}</small> : null}
      </span>
      <input type="checkbox" role="switch" name={name} defaultChecked={defaultChecked} />
    </label>
  );
}
