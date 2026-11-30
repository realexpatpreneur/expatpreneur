import { newId, type NodeStyle, type PbNode, type Props } from "./types";

// Every widget the builder offers: what it is called, where it sits in the
// panel, what it starts with, the settings on its Content tab, and which
// groups of settings its Style tab shows.

export type FieldKind =
  | "text"
  | "textarea"
  | "rich"
  | "number"
  | "select"
  | "seg"
  | "toggle"
  | "image"
  | "link"
  | "icon"
  | "items"
  | "menu"
  | "village"
  | "datetime";

export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  options?: [string, string][];
  hint?: string;
  placeholder?: string;
  fields?: Field[];
  // For a list of items: what one new item starts as, and which field
  // names it in the list.
  blank?: Props;
  title?: string;
  // Only shown when another setting has a given value.
  when?: [string, string[]];
};

export type Category = "layout" | "basic" | "media" | "platform" | "site";
export const CATEGORIES: [Category, string][] = [
  ["layout", "Layout"],
  ["basic", "Basic"],
  ["media", "Media and more"],
  ["platform", "From the platform"],
  ["site", "Header and footer"],
];

export type WidgetSpec = {
  type: string;
  label: string;
  icon: string;
  cat: Category;
  about: string;
  defaults: Props;
  style?: NodeStyle;
  fields: Field[];
  styles: string[];
  // Shows rows from the database, which the page loads when it renders.
  live?: boolean;
  // The setting that can be typed straight onto the canvas.
  inline?: string;
};

const LINK_TARGET: Field = { key: "newTab", label: "Open in a new tab", kind: "toggle" };

const HEADING_LOOKS: [string, string][] = [
  ["display", "Display, the largest"],
  ["h1", "Page heading"],
  ["h2", "Section heading"],
  ["h3", "Small heading"],
  ["h4", "Card heading"],
  ["eyebrow", "Eyebrow, small capitals"],
];

const BUTTON_LOOKS: [string, string][] = [
  ["dark", "Dark"],
  ["line", "Outline"],
  ["mint", "Mint"],
  ["light", "Outline, on dark"],
  ["white", "White"],
  ["link", "Underlined link"],
];

const COUNT: Field = { key: "count", label: "How many", kind: "number" };
const LAYOUT_CARDS: Field = {
  key: "layout",
  label: "Show them as",
  kind: "seg",
  options: [
    ["cards", "Cards"],
    ["list", "A list"],
  ],
};

export const WIDGETS: WidgetSpec[] = [
  // ------------------------------------------------------------ layout
  {
    type: "container",
    label: "Container",
    icon: "box",
    cat: "layout",
    about: "Holds other widgets in a row or a column. A container at the top of the page is a section.",
    defaults: { width: "boxed", tag: "section", tone: "light" },
    fields: [
      {
        key: "width",
        label: "Width",
        kind: "seg",
        options: [
          ["boxed", "Boxed"],
          ["full", "Full width"],
        ],
        hint: "Boxed keeps what is inside to the site's reading width.",
      },
      {
        key: "tone",
        label: "Colours",
        kind: "seg",
        options: [
          ["light", "On light"],
          ["dark", "On dark"],
        ],
        hint: "On dark turns headings, text and outline buttons light.",
      },
      { key: "link", label: "Make the whole box a link", kind: "link" },
      {
        key: "tag",
        label: "HTML tag",
        kind: "select",
        options: [
          ["section", "section"],
          ["div", "div"],
          ["header", "header"],
          ["footer", "footer"],
          ["aside", "aside"],
          ["nav", "nav"],
        ],
      },
    ],
    styles: ["layout", "size", "bg", "border", "hover"],
  },

  // ------------------------------------------------------------ basic
  {
    type: "heading",
    label: "Heading",
    icon: "heading",
    cat: "basic",
    about: "A title, from the largest display line to a small eyebrow.",
    defaults: { text: "Write your heading", look: "h2", tag: "h2" },
    inline: "text",
    fields: [
      { key: "text", label: "Words", kind: "textarea" },
      { key: "look", label: "Look", kind: "select", options: HEADING_LOOKS },
      {
        key: "tag",
        label: "HTML tag",
        kind: "select",
        options: [
          ["h1", "h1, once per page"],
          ["h2", "h2"],
          ["h3", "h3"],
          ["h4", "h4"],
          ["p", "p, not a heading"],
          ["div", "div"],
        ],
      },
      { key: "link", label: "Link", kind: "link" },
    ],
    styles: ["type", "size", "bg", "border"],
  },
  {
    type: "text",
    label: "Text",
    icon: "text",
    cat: "basic",
    about: "Paragraphs, with bold, italics, links and bullet lists.",
    defaults: { body: "Write a paragraph here. Select it and use the panel on the left to change the words.", look: "body" },
    fields: [
      { key: "body", label: "Words", kind: "rich" },
      {
        key: "look",
        label: "Look",
        kind: "select",
        options: [
          ["lead", "Lead, larger"],
          ["body", "Body"],
          ["small", "Small"],
        ],
      },
    ],
    styles: ["type", "size", "bg", "border"],
  },
  {
    type: "button",
    label: "Button",
    icon: "button",
    cat: "basic",
    about: "A button or a link, with an optional arrow.",
    defaults: { label: "Request your invitation", href: "/apply", look: "dark", size: "md", arrow: true },
    inline: "label",
    fields: [
      { key: "label", label: "Words", kind: "text" },
      { key: "href", label: "Link", kind: "link" },
      LINK_TARGET,
      { key: "look", label: "Look", kind: "select", options: BUTTON_LOOKS },
      {
        key: "size",
        label: "Size",
        kind: "seg",
        options: [
          ["sm", "Small"],
          ["md", "Medium"],
          ["lg", "Large"],
        ],
      },
      { key: "arrow", label: "Arrow after the words", kind: "toggle" },
      { key: "full", label: "As wide as its column", kind: "toggle" },
    ],
    styles: ["type", "bg", "border", "hover", "size"],
  },
  {
    type: "image",
    label: "Image",
    icon: "image",
    cat: "basic",
    about: "A picture, with an optional caption and link.",
    defaults: { src: "/brand/members.jpg", alt: "Members talking at a gathering", caption: "" },
    style: { d: { radius: "16px" } },
    fields: [
      { key: "src", label: "Picture", kind: "image" },
      { key: "alt", label: "What it shows", kind: "text", hint: "Read aloud to people who cannot see it." },
      { key: "caption", label: "Caption", kind: "text" },
      { key: "link", label: "Link", kind: "link" },
      {
        key: "fit",
        label: "Fit",
        kind: "seg",
        options: [
          ["cover", "Fill"],
          ["contain", "Whole picture"],
        ],
      },
    ],
    styles: ["image", "size", "border"],
  },
  {
    type: "icon",
    label: "Icon",
    icon: "star",
    cat: "basic",
    about: "One icon, plain or in a tile.",
    defaults: { icon: "sparkle", frame: "tile" },
    fields: [
      { key: "icon", label: "Icon", kind: "icon" },
      {
        key: "frame",
        label: "Frame",
        kind: "seg",
        options: [
          ["none", "None"],
          ["tile", "Tile"],
          ["round", "Circle"],
        ],
      },
      { key: "link", label: "Link", kind: "link" },
    ],
    styles: ["icon", "type"],
  },
  {
    type: "iconbox",
    label: "Icon box",
    icon: "iconbox",
    cat: "basic",
    about: "An icon, a heading and a line of text, for features and benefits.",
    defaults: { icon: "users", title: "A Circle of fifty", text: "Your home base, small enough that people know your name.", place: "top" },
    fields: [
      { key: "icon", label: "Icon", kind: "icon" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      { key: "link", label: "Link", kind: "link" },
      {
        key: "place",
        label: "Icon position",
        kind: "seg",
        options: [
          ["top", "Above"],
          ["left", "Beside"],
        ],
      },
    ],
    styles: ["icon", "type", "bg", "border", "hover"],
  },
  {
    type: "imagebox",
    label: "Image box",
    icon: "imagebox",
    cat: "basic",
    about: "A picture with a heading and text under it.",
    defaults: { src: "/brand/table.jpg", alt: "", title: "Dinner, once a month", text: "Every Village gathers at least once a month, in person.", link: "" },
    fields: [
      { key: "src", label: "Picture", kind: "image" },
      { key: "alt", label: "What it shows", kind: "text" },
      { key: "title", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      { key: "link", label: "Link", kind: "link" },
    ],
    styles: ["image", "type", "bg", "border", "hover"],
  },
  {
    type: "list",
    label: "Icon list",
    icon: "list",
    cat: "basic",
    about: "A list of short lines, each with an icon and an optional link.",
    defaults: {
      icon: "check",
      items: [
        { text: "Invitation only", href: "" },
        { text: "A Circle of up to fifty members", href: "" },
        { text: "A gathering in your city every month", href: "" },
      ],
    },
    fields: [
      { key: "icon", label: "Icon for every line", kind: "icon" },
      {
        key: "items",
        label: "Lines",
        kind: "items",
        title: "text",
        blank: { text: "A new line", href: "" },
        fields: [
          { key: "text", label: "Words", kind: "text" },
          { key: "href", label: "Link", kind: "link" },
        ],
      },
      {
        key: "inline",
        label: "Layout",
        kind: "seg",
        options: [
          ["", "One under another"],
          ["1", "Side by side"],
        ],
      },
    ],
    styles: ["icon", "type"],
  },
  {
    type: "steps",
    label: "Steps",
    icon: "steps",
    cat: "basic",
    about: "Numbered steps, each with a heading and a line.",
    defaults: {
      items: [
        { title: "Request an invitation", text: "Tell us about you, your business and your expat journey." },
        { title: "Review", text: "Every request is read personally." },
        { title: "Join your Circle", text: "You are placed in a Circle and added to its WhatsApp group." },
      ],
      layout: "row",
    },
    fields: [
      {
        key: "items",
        label: "Steps",
        kind: "items",
        title: "title",
        blank: { title: "A new step", text: "" },
        fields: [
          { key: "title", label: "Heading", kind: "text" },
          { key: "text", label: "Text", kind: "textarea" },
        ],
      },
      {
        key: "layout",
        label: "Layout",
        kind: "seg",
        options: [
          ["row", "Across"],
          ["column", "Down"],
        ],
      },
    ],
    styles: ["grid", "type", "bg", "border"],
  },
  {
    type: "counter",
    label: "Number",
    icon: "counter",
    cat: "basic",
    about: "A large number with a label, such as 50 members.",
    defaults: { number: "50", suffix: "", label: "members in a Circle" },
    inline: "number",
    fields: [
      { key: "prefix", label: "Before the number", kind: "text" },
      { key: "number", label: "Number", kind: "text" },
      { key: "suffix", label: "After the number", kind: "text" },
      { key: "label", label: "Label", kind: "text" },
    ],
    styles: ["type", "bg", "border"],
  },
  {
    type: "quote",
    label: "Quote",
    icon: "quote",
    cat: "basic",
    about: "Somebody's words, with their name, role and photo.",
    defaults: {
      text: "I arrived knowing nobody. Within a month I had a lawyer, a designer and three friends.",
      name: "Inès",
      role: "Founder, Lisbon",
      photo: "/brand/face-b.jpg",
    },
    inline: "text",
    fields: [
      { key: "text", label: "Words", kind: "textarea" },
      { key: "name", label: "Name", kind: "text" },
      { key: "role", label: "Role or city", kind: "text" },
      { key: "photo", label: "Photo", kind: "image" },
    ],
    styles: ["type", "bg", "border"],
  },
  {
    type: "badge",
    label: "Label",
    icon: "tag",
    cat: "basic",
    about: "A small rounded label, such as Launching soon.",
    defaults: { text: "Launching soon", dot: true },
    inline: "text",
    fields: [
      { key: "text", label: "Words", kind: "text" },
      { key: "dot", label: "Coloured dot", kind: "toggle" },
    ],
    styles: ["type", "bg", "border"],
  },
  {
    type: "divider",
    label: "Divider",
    icon: "divider",
    cat: "basic",
    about: "A line across, to separate things.",
    defaults: { weight: "1", colour: "#E3E6EA", style: "solid" },
    fields: [
      {
        key: "style",
        label: "Line",
        kind: "seg",
        options: [
          ["solid", "Solid"],
          ["dashed", "Dashed"],
          ["dotted", "Dotted"],
        ],
      },
      { key: "weight", label: "Thickness in pixels", kind: "number" },
      { key: "colour", label: "Colour", kind: "text", placeholder: "#E3E6EA" },
    ],
    styles: ["size"],
  },
  {
    type: "spacer",
    label: "Spacer",
    icon: "spacer",
    cat: "basic",
    about: "Empty space, as tall as you set it.",
    defaults: { height: "48" },
    fields: [{ key: "height", label: "Height in pixels", kind: "number" }],
    styles: [],
  },

  // ------------------------------------------------------------ media and more
  {
    type: "video",
    label: "Video",
    icon: "video",
    cat: "media",
    about: "A YouTube or Vimeo video, or a video file.",
    defaults: { url: "", cover: "", ratio: "16/9" },
    style: { d: { radius: "16px" } },
    fields: [
      { key: "url", label: "Video link", kind: "text", placeholder: "https://www.youtube.com/watch?v=..." },
      { key: "cover", label: "Picture before it plays", kind: "image" },
      {
        key: "ratio",
        label: "Shape",
        kind: "seg",
        options: [
          ["16/9", "Wide"],
          ["4/3", "Classic"],
          ["1/1", "Square"],
          ["9/16", "Tall"],
        ],
      },
    ],
    styles: ["size", "border"],
  },
  {
    type: "gallery",
    label: "Gallery",
    icon: "gallery",
    cat: "media",
    about: "A grid of pictures.",
    defaults: {
      items: [
        { src: "/brand/members.jpg", alt: "" },
        { src: "/brand/table.jpg", alt: "" },
        { src: "/brand/cafe.jpg", alt: "" },
      ],
      cols: "3",
      ratio: "4/3",
    },
    style: { d: { radius: "12px", gap: "12px" } },
    fields: [
      {
        key: "items",
        label: "Pictures",
        kind: "items",
        title: "alt",
        blank: { src: "", alt: "" },
        fields: [
          { key: "src", label: "Picture", kind: "image" },
          { key: "alt", label: "What it shows", kind: "text" },
        ],
      },
      { key: "cols", label: "Pictures in a row", kind: "seg", options: [["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]] },
      {
        key: "ratio",
        label: "Shape",
        kind: "seg",
        options: [
          ["4/3", "Classic"],
          ["1/1", "Square"],
          ["3/4", "Tall"],
          ["16/9", "Wide"],
        ],
      },
    ],
    styles: ["grid", "border"],
  },
  {
    type: "faces",
    label: "Faces",
    icon: "users",
    cat: "media",
    about: "A row of overlapping photos, with a line beside them.",
    defaults: {
      items: [{ src: "/brand/cafe.jpg" }, { src: "/brand/face-c.jpg" }, { src: "/brand/face-a.jpg" }],
      text: "Members in six Villages",
      size: "44",
    },
    fields: [
      {
        key: "items",
        label: "Photos",
        kind: "items",
        title: "src",
        blank: { src: "" },
        fields: [{ key: "src", label: "Photo", kind: "image" }],
      },
      { key: "text", label: "Line beside them", kind: "text" },
      { key: "size", label: "Photo size in pixels", kind: "number" },
    ],
    styles: ["type"],
  },
  {
    type: "accordion",
    label: "Questions",
    icon: "accordion",
    cat: "media",
    about: "Questions that open to show their answers.",
    defaults: {
      items: [
        { title: "Who can join?", body: "Anyone building a business in a country that is not their country of origin." },
        { title: "How much does it cost?", body: "Membership is by invitation and costs nothing. One paid plan opens the rest of the network." },
      ],
      first: true,
    },
    fields: [
      {
        key: "items",
        label: "Questions",
        kind: "items",
        title: "title",
        blank: { title: "A new question", body: "" },
        fields: [
          { key: "title", label: "Question", kind: "text" },
          { key: "body", label: "Answer", kind: "textarea" },
        ],
      },
      { key: "first", label: "First one open", kind: "toggle" },
    ],
    styles: ["type", "bg", "border"],
  },
  {
    type: "tabs",
    label: "Tabs",
    icon: "tabs",
    cat: "media",
    about: "Several panels of text, one shown at a time.",
    defaults: {
      items: [
        { title: "Local", body: "Your Village, your Circle and a gathering every month." },
        { title: "Global", body: "Members, events and markets in every Village." },
      ],
    },
    fields: [
      {
        key: "items",
        label: "Tabs",
        kind: "items",
        title: "title",
        blank: { title: "A new tab", body: "" },
        fields: [
          { key: "title", label: "Tab", kind: "text" },
          { key: "body", label: "Text", kind: "textarea" },
        ],
      },
    ],
    styles: ["type", "bg", "border"],
  },
  {
    type: "note",
    label: "Note",
    icon: "info",
    cat: "media",
    about: "A highlighted box with a heading and a line, for something people must not miss.",
    defaults: { tone: "blue", title: "Good to know", text: "Membership is by invitation. Every request is read personally." },
    fields: [
      { key: "title", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      {
        key: "tone",
        label: "Colour",
        kind: "seg",
        options: [
          ["blue", "Blue"],
          ["mint", "Mint"],
          ["sun", "Sun"],
          ["ink", "Ink"],
        ],
      },
    ],
    styles: ["type", "border"],
  },
  {
    type: "map",
    label: "Map",
    icon: "pin",
    cat: "media",
    about: "A map of a place or an address.",
    defaults: { place: "Dubai", zoom: "12", height: "360" },
    style: { d: { radius: "16px" } },
    fields: [
      { key: "place", label: "Place or address", kind: "text" },
      { key: "zoom", label: "Zoom, from 3 to 18", kind: "number" },
      { key: "height", label: "Height in pixels", kind: "number" },
    ],
    styles: ["border", "size"],
  },
  {
    type: "embed",
    label: "Embed",
    icon: "code",
    cat: "media",
    about: "A page from another site shown inside this one, such as a form or a calendar.",
    defaults: { url: "", height: "480", title: "" },
    fields: [
      { key: "url", label: "Address to show", kind: "text", placeholder: "https://", hint: "Only addresses starting https:// are shown." },
      { key: "title", label: "What it is", kind: "text" },
      { key: "height", label: "Height in pixels", kind: "number" },
    ],
    styles: ["border", "size"],
  },

  // ------------------------------------------------------------ from the platform
  {
    type: "events",
    label: "Events",
    icon: "cal",
    cat: "platform",
    about: "Coming gatherings, open to the public, straight from Events.",
    live: true,
    defaults: { count: "3", village: "", layout: "cards", empty: "No open gatherings are planned yet." },
    fields: [
      COUNT,
      { key: "village", label: "Only this Village", kind: "village" },
      LAYOUT_CARDS,
      { key: "empty", label: "When there are none", kind: "text" },
    ],
    styles: ["grid", "type"],
  },
  {
    type: "villages",
    label: "Villages",
    icon: "globe",
    cat: "platform",
    about: "The Villages, with their members and Circles, from the Villages list.",
    live: true,
    defaults: { count: "8", status: "public", layout: "cards" },
    fields: [
      COUNT,
      {
        key: "status",
        label: "Which",
        kind: "select",
        options: [
          ["public", "Open, launching and explored"],
          ["open", "Open only"],
          ["launching", "Launching only"],
        ],
      },
      LAYOUT_CARDS,
    ],
    styles: ["grid", "type"],
  },
  {
    type: "businesses",
    label: "Businesses",
    icon: "briefcase",
    cat: "platform",
    about: "Members' businesses that are shown publicly.",
    live: true,
    defaults: { count: "6", category: "", layout: "cards" },
    fields: [COUNT, { key: "category", label: "Only this kind", kind: "text", placeholder: "Leave empty for all" }, LAYOUT_CARDS],
    styles: ["grid", "type"],
  },
  {
    type: "articles",
    label: "Articles",
    icon: "book",
    cat: "platform",
    about: "The latest public stories and articles from Media.",
    live: true,
    defaults: { count: "3", kind: "", layout: "cards" },
    fields: [
      COUNT,
      {
        key: "kind",
        label: "Which",
        kind: "select",
        options: [
          ["", "Every kind"],
          ["story", "Member stories"],
          ["guide", "Guides"],
          ["note", "Notes"],
        ],
      },
      LAYOUT_CARDS,
    ],
    styles: ["grid", "type"],
  },
  {
    type: "watch",
    label: "Videos and podcasts",
    icon: "play",
    cat: "platform",
    about: "The latest videos and podcast episodes from Watch and Listen.",
    live: true,
    defaults: { count: "3", kind: "", layout: "cards" },
    fields: [
      COUNT,
      {
        key: "kind",
        label: "Which",
        kind: "select",
        options: [
          ["", "Both"],
          ["video", "Videos"],
          ["episode", "Podcast episodes"],
        ],
      },
      LAYOUT_CARDS,
    ],
    styles: ["grid", "type"],
  },
  {
    type: "people",
    label: "Members",
    icon: "users",
    cat: "platform",
    about: "Members who have chosen to appear publicly, with their photo and what they do.",
    live: true,
    defaults: { count: "8", layout: "cards" },
    fields: [COUNT, { key: "village", label: "Only this Village", kind: "village" }, LAYOUT_CARDS],
    styles: ["grid", "type"],
  },
  {
    type: "courses",
    label: "Courses",
    icon: "book",
    cat: "platform",
    about: "Published courses from Learning.",
    live: true,
    defaults: { count: "3", layout: "cards" },
    fields: [COUNT, LAYOUT_CARDS],
    styles: ["grid", "type"],
  },
  {
    type: "plans",
    label: "Plans",
    icon: "card",
    cat: "platform",
    about: "The membership plans with each Village's prices and founding places, exactly as on the Membership page. Change them under Plans and benefits.",
    live: true,
    defaults: {},
    fields: [],
    styles: [],
  },
  {
    type: "stats",
    label: "Network numbers",
    icon: "counter",
    cat: "platform",
    about: "Live counts: members, Villages, Circles and events, kept up to date by themselves.",
    live: true,
    defaults: { show: "all" },
    fields: [
      {
        key: "show",
        label: "Which numbers",
        kind: "select",
        options: [
          ["all", "Members, Villages, Circles and events"],
          ["three", "Members, Villages and Circles"],
        ],
      },
    ],
    styles: ["grid", "type"],
  },
  {
    type: "newsletter",
    label: "Newsletter sign up",
    icon: "mail",
    cat: "platform",
    about: "The monthly newsletter form, which adds people to the newsletter list.",
    defaults: { source: "page" },
    fields: [{ key: "source", label: "Where they signed up, for the list", kind: "text" }],
    styles: ["bg", "border"],
  },
  {
    type: "apply",
    label: "Invitation request form",
    icon: "send",
    cat: "platform",
    about: "The form for requesting an invitation, which arrives under Invitation requests.",
    live: true,
    defaults: {},
    fields: [],
    styles: ["bg", "border"],
  },
  {
    type: "contact",
    label: "Contact form",
    icon: "chat",
    cat: "platform",
    about: "The contact form, which arrives under Requests for the Global team.",
    live: true,
    defaults: { kind: "general" },
    fields: [
      {
        key: "kind",
        label: "What it is about",
        kind: "select",
        options: [
          ["general", "A general question"],
          ["partnership", "A partnership"],
          ["press", "Press"],
        ],
        hint: "A link to this page ending ?kind=press opens it on that choice.",
      },
    ],
    styles: ["bg", "border"],
  },

  // ------------------------------------------------------------ header and footer
  {
    type: "logo",
    label: "Logo",
    icon: "home",
    cat: "site",
    about: "The ExpatPreneurs name, linking home.",
    defaults: { tone: "dark", href: "/" },
    fields: [
      {
        key: "tone",
        label: "Colours",
        kind: "seg",
        options: [
          ["dark", "For light backgrounds"],
          ["light", "For dark backgrounds"],
        ],
      },
      { key: "href", label: "Link", kind: "link" },
    ],
    styles: ["size"],
  },
  {
    type: "menu",
    label: "Menu",
    icon: "menu",
    cat: "site",
    about: "A menu kept under Content, Menus, across or down.",
    live: true,
    defaults: { menu: "header", dir: "row", title: "" },
    fields: [
      { key: "menu", label: "Which menu", kind: "menu" },
      { key: "title", label: "Heading above it", kind: "text" },
      {
        key: "dir",
        label: "Layout",
        kind: "seg",
        options: [
          ["row", "Across"],
          ["column", "Down"],
        ],
      },
      { key: "phone", label: "Hide on phones (the phone menu button shows it instead)", kind: "toggle" },
    ],
    styles: ["type", "hover"],
  },
  {
    type: "account",
    label: "Sign in buttons",
    icon: "user",
    cat: "site",
    about: "Log in and Request your invitation for visitors; Home and the member's photo once signed in.",
    live: true,
    defaults: { cta: "Request your invitation", search: true },
    fields: [
      { key: "cta", label: "Button words for visitors", kind: "text" },
      { key: "search", label: "Show a search button", kind: "toggle" },
    ],
    styles: [],
  },
  {
    type: "phonemenu",
    label: "Phone menu button",
    icon: "menu",
    cat: "site",
    about: "The button that opens the full menu on phones. Hidden on computers.",
    live: true,
    defaults: {},
    fields: [],
    styles: [],
  },
  {
    type: "social",
    label: "Social links",
    icon: "share",
    cat: "site",
    about: "Icons linking to the network's pages elsewhere.",
    defaults: { items: [] },
    fields: [
      {
        key: "items",
        label: "Links",
        kind: "items",
        title: "net",
        blank: { net: "linkedin", href: "" },
        fields: [
          {
            key: "net",
            label: "Where",
            kind: "select",
            options: [
              ["linkedin", "LinkedIn"],
              ["instagram", "Instagram"],
              ["youtube", "YouTube"],
            ],
          },
          { key: "href", label: "Address", kind: "link" },
        ],
      },
    ],
    styles: ["icon"],
  },
  {
    type: "smallprint",
    label: "Small print",
    icon: "text",
    cat: "site",
    about: "The copyright line, with the year kept current.",
    defaults: { text: "ExpatPreneurs Global. All rights reserved." },
    inline: "text",
    fields: [{ key: "text", label: "Words after the year", kind: "text" }],
    styles: ["type"],
  },
];

export const widget = (type: string) => WIDGETS.find((w) => w.type === type);

// The settings on the Style tab, in groups.
export type StyleField = {
  key: string;
  label: string;
  kind: "unit" | "colour" | "seg" | "select" | "spacing" | "image" | "range" | "toggle";
  options?: [string, string][];
  units?: string[];
};

export const STYLE_GROUPS: Record<string, { label: string; tab: "style" | "advanced"; fields: StyleField[]; containerOnly?: boolean }> = {
  layout: {
    label: "Layout",
    tab: "style",
    containerOnly: true,
    fields: [
      { key: "dir", label: "Direction", kind: "seg", options: [["column", "Down"], ["row", "Across"]] },
      { key: "justify", label: "Spread along", kind: "select", options: [["start", "From the start"], ["center", "Centred"], ["end", "To the end"], ["between", "Spread out"], ["around", "Even space around"]] },
      { key: "items", label: "Line up across", kind: "seg", options: [["stretch", "Fill"], ["start", "Start"], ["center", "Centre"], ["end", "End"]] },
      { key: "gap", label: "Space between", kind: "unit", units: ["px", "rem"] },
      { key: "wrap", label: "When there is no room", kind: "seg", options: [["nowrap", "Squeeze"], ["wrap", "Wrap"]] },
      { key: "inner", label: "Content width", kind: "unit", units: ["px", "%"] },
      { key: "minh", label: "Least height", kind: "unit", units: ["px", "vh"] },
    ],
  },
  size: {
    label: "Size",
    tab: "style",
    fields: [
      { key: "width", label: "Width in a row", kind: "unit", units: ["%", "px"] },
      { key: "w", label: "Width", kind: "unit", units: ["%", "px"] },
      { key: "maxw", label: "Widest it can be", kind: "unit", units: ["px", "%"] },
      { key: "grow", label: "Fill the space left", kind: "toggle" },
      { key: "self", label: "Line up on its own", kind: "seg", options: [["", "As set"], ["start", "Start"], ["center", "Centre"], ["end", "End"]] },
    ],
  },
  type: {
    label: "Text",
    tab: "style",
    fields: [
      { key: "color", label: "Colour", kind: "colour" },
      { key: "align", label: "Alignment", kind: "seg", options: [["left", "Left"], ["center", "Centre"], ["right", "Right"]] },
      { key: "size", label: "Size", kind: "unit", units: ["px", "rem", "em"] },
      { key: "weight", label: "Weight", kind: "select", options: [["", "As the look sets it"], ["400", "Regular"], ["500", "Medium"], ["600", "Semi bold"], ["700", "Bold"], ["800", "Extra bold"]] },
      { key: "lh", label: "Line height", kind: "unit", units: ["", "px"] },
      { key: "ls", label: "Letter spacing", kind: "unit", units: ["em", "px"] },
      { key: "font", label: "Typeface", kind: "seg", options: [["", "Inter"], ["serif", "Playfair"]] },
      { key: "italic", label: "Italic", kind: "seg", options: [["", "No"], ["1", "Yes"]] },
      { key: "transform", label: "Capitals", kind: "seg", options: [["", "As typed"], ["uppercase", "All capitals"]] },
    ],
  },
  bg: {
    label: "Background",
    tab: "style",
    fields: [
      { key: "bg", label: "Colour", kind: "colour" },
      { key: "bgImg", label: "Picture", kind: "image" },
      { key: "bgSize", label: "Picture fit", kind: "seg", options: [["cover", "Fill"], ["contain", "Whole"]] },
      { key: "bgPos", label: "Picture position", kind: "seg", options: [["center", "Centre"], ["top", "Top"], ["bottom", "Bottom"]] },
      { key: "overlay", label: "Colour over the picture", kind: "colour" },
      { key: "overlayOp", label: "How strong, out of 100", kind: "range" },
    ],
  },
  border: {
    label: "Border and corners",
    tab: "style",
    fields: [
      { key: "bw", label: "Border thickness", kind: "unit", units: ["px"] },
      { key: "bs", label: "Border line", kind: "seg", options: [["solid", "Solid"], ["dashed", "Dashed"]] },
      { key: "bc", label: "Border colour", kind: "colour" },
      { key: "radius", label: "Rounded corners", kind: "unit", units: ["px", "%"] },
      { key: "shadow", label: "Shadow", kind: "select", options: [["", "None"], ["soft", "Soft"], ["deep", "Deep"], ["lift", "Hard edge, ink"], ["mint", "Hard edge, mint"]] },
    ],
  },
  hover: {
    label: "When the pointer is over it",
    tab: "style",
    fields: [
      { key: "hbg", label: "Background", kind: "colour" },
      { key: "hcolor", label: "Text", kind: "colour" },
      { key: "hbc", label: "Border", kind: "colour" },
    ],
  },
  icon: {
    label: "Icon",
    tab: "style",
    fields: [
      { key: "isize", label: "Size", kind: "unit", units: ["px"] },
      { key: "icolor", label: "Colour", kind: "colour" },
      { key: "ibg", label: "Tile colour", kind: "colour" },
    ],
  },
  image: {
    label: "Picture",
    tab: "style",
    fields: [{ key: "imgh", label: "Height", kind: "unit", units: ["px", "vh"] }],
  },
  grid: {
    label: "Grid",
    tab: "style",
    fields: [
      { key: "cols", label: "In a row", kind: "seg", options: [["", "Auto"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]] },
      { key: "gap", label: "Space between", kind: "unit", units: ["px"] },
    ],
  },
  spacing: {
    label: "Spacing",
    tab: "advanced",
    fields: [
      { key: "pad", label: "Space inside", kind: "spacing" },
      { key: "mar", label: "Space outside", kind: "spacing" },
    ],
  },
  position: {
    label: "Position",
    tab: "advanced",
    fields: [
      { key: "pos", label: "Position", kind: "seg", options: [["static", "In the flow"], ["absolute", "Placed freely"], ["sticky", "Stays in view"]] },
      { key: "top", label: "From the top", kind: "unit", units: ["px", "%"] },
      { key: "right", label: "From the right", kind: "unit", units: ["px", "%"] },
      { key: "bottom", label: "From the bottom", kind: "unit", units: ["px", "%"] },
      { key: "left", label: "From the left", kind: "unit", units: ["px", "%"] },
    ],
  },
  effects: {
    label: "Motion and visibility",
    tab: "advanced",
    fields: [
      { key: "anim", label: "When it scrolls into view", kind: "select", options: [["", "Nothing"], ["fade-up", "Fade up"], ["fade", "Fade in"], ["zoom", "Grow in"], ["slide-left", "Slide from the right"]] },
      { key: "op", label: "Opacity, out of 100", kind: "range" },
      { key: "z", label: "Stacking order", kind: "unit", units: [""] },
      { key: "hide", label: "Hide on this screen", kind: "toggle" },
    ],
  },
};

export const ADVANCED_FIELDS: Field[] = [
  { key: "anchor", label: "Anchor, for links to this spot", kind: "text", placeholder: "faq", hint: "A link to #faq scrolls here." },
  { key: "cls", label: "Extra class names", kind: "text" },
];

// A widget, ready to put on the page.
export function make(type: string, over: Props = {}): PbNode {
  const spec = widget(type);
  const node: PbNode = {
    id: newId(),
    type,
    props: JSON.parse(JSON.stringify({ ...(spec?.defaults ?? {}), ...over })),
    style: spec?.style ? JSON.parse(JSON.stringify(spec.style)) : undefined,
  };
  if (type === "container") node.kids = [];
  return node;
}

// The layouts offered when adding a section: each number is a column's
// share of the width.
export const LAYOUTS: { key: string; cols: number[]; label: string }[] = [
  { key: "1", cols: [100], label: "One column" },
  { key: "50-50", cols: [50, 50], label: "Two equal" },
  { key: "33-33-33", cols: [33.33, 33.33, 33.33], label: "Three equal" },
  { key: "25x4", cols: [25, 25, 25, 25], label: "Four equal" },
  { key: "33-66", cols: [33.33, 66.66], label: "A third, two thirds" },
  { key: "66-33", cols: [66.66, 33.33], label: "Two thirds, a third" },
  { key: "40-60", cols: [40, 60], label: "Narrow, wide" },
  { key: "60-40", cols: [60, 40], label: "Wide, narrow" },
  { key: "25-50-25", cols: [25, 50, 25], label: "Narrow, wide, narrow" },
];

// A section with a layout: a boxed container across the page and, for
// more than one column, a column container for each.
export function section(cols: number[]): PbNode {
  const s = make("container");
  s.style = { d: { pad: "80px 0px 80px 0px", gap: "24px" }, m: { pad: "56px 0px 56px 0px" } };
  if (cols.length === 1) return s;
  s.style.d!.dir = "row";
  s.style.d!.gap = "32px";
  s.style.m = { ...(s.style.m ?? {}), dir: "column" };
  s.kids = cols.map((w) => {
    const c = make("container", { width: "full", tag: "div" });
    c.style = { d: { width: `${w}%`, gap: "16px" } };
    return c;
  });
  return s;
}
