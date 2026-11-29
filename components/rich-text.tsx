"use client";

import { RichEditor } from "@/components/rich-editor";
export { pageToHtml as toHtml } from "@/lib/markup";

// The writing box for wording on the public pages. The same editor as
// courses, saving in the house style those pages already read.
export function RichText({
  name,
  defaultValue = "",
  placeholder,
  rows = 8,
  onChange,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
  onChange?: (value: string) => void;
}) {
  return (
    <RichEditor
      name={name}
      defaultValue={defaultValue}
      placeholder={placeholder}
      dialect="page"
      minHeight={Math.max(110, rows * 28)}
      onChange={onChange}
    />
  );
}
