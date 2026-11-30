// A person's first name, and the label for a link to their profile, so a
// link says whose profile it opens rather than "Their profile".
export const firstName = (full: string | null | undefined) =>
  (full ?? "").trim().split(/\s+/)[0] || "Their";

export const profileOf = (full: string | null | undefined) => {
  const first = firstName(full);
  if (first === "Their") return "Their profile";
  return `${first}${/s$/i.test(first) ? "'" : "'s"} profile`;
};
