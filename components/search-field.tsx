import { Ic } from "@/components/icon";

// The one search box for workspace lists: an icon, the field and the
// button inside a single rounded frame, as on the public site. Filters
// already chosen ride along as hidden fields, so searching keeps them.
export function SearchField({
  value,
  placeholder,
  action,
  keep = {},
  name = "q",
  label = "Search",
}: {
  value?: string;
  placeholder: string;
  action?: string;
  keep?: Record<string, string | null | undefined>;
  name?: string;
  label?: string;
}) {
  return (
    <form className="sf" action={action} role="search">
      {Object.entries(keep).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null
      )}
      <Ic name="search" />
      <input name={name} defaultValue={value} placeholder={placeholder} aria-label={label} />
      <button type="submit">Search</button>
    </form>
  );
}
