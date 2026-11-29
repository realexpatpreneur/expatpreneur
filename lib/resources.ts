// How each kind of resource looks and is named, shared by the library
// and the page for one resource.
export const KIND_LOOK: Record<string, { icon: string; tone: "blue" | "sun" | "pink" }> = {
  guide: { icon: "book", tone: "blue" },
  template: { icon: "edit", tone: "sun" },
  recording: { icon: "play", tone: "pink" },
};

export const kindLabel: Record<string, string> = {
  guide: "Guide",
  template: "Template",
  recording: "Recording",
};
