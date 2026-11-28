import type { ReactNode } from "react";
import { Ic } from "@/components/icon";

// Admin screens that keep a list of things (resources, videos, groups,
// Villages) show each one as a single row. Its form opens under the row
// only when somebody chooses to edit it, so fifty items read as a list
// of fifty lines rather than fifty open forms.

export function EditList({ children }: { children: ReactNode }) {
  return <div className="ed-list">{children}</div>;
}

export function EditRow({
  mark,
  title,
  meta,
  status,
  children,
}: {
  mark?: ReactNode;
  title: string;
  meta?: ReactNode;
  status?: ReactNode;
  children: ReactNode;
}) {
  return (
    <details className="ed">
      <summary>
        {mark}
        <span className="ed-t">
          <b>{title}</b>
          {meta ? <small>{meta}</small> : null}
        </span>
        {status ?? null}
        <span className="ed-edit">
          Edit
          <Ic name="chevd" />
        </span>
      </summary>
      <div className="ed-body">{children}</div>
    </details>
  );
}

// The button that opens the form for a new one, as a panel under it.
export function AddPanel({
  label,
  children,
  open,
}: {
  label: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="ed-add" open={open}>
      <summary className="btn btn-primary">
        <Ic name="plus" />
        {label}
      </summary>
      <div className="ed-add-body">{children}</div>
    </details>
  );
}
