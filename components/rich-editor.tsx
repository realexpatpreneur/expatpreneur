"use client";

import { useRef, useState, type ReactNode } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { fromEditor, toEditorHtml, type Dialect, type DocNode } from "@/lib/markup";

// A writing box that looks like the page it ends up on. People press
// buttons for headings, bold, lists and links and see the result as they
// type. What is saved is the same simple text the pages already read, so
// everything written before this editor still opens and shows as it did.
export function RichEditor({
  name,
  defaultValue = "",
  placeholder,
  dialect = "prose",
  minHeight = 200,
  label,
  onChange,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  dialect?: Dialect;
  minHeight?: number;
  label?: string;
  onChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const linkBox = useRef<HTMLInputElement>(null);

  function openLink(ed: Editor) {
    setHref((ed.getAttributes("link").href as string | undefined) ?? "");
    setLinkOpen(true);
    requestAnimationFrame(() => linkBox.current?.focus());
  }

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "Start writing" }),
    ],
    content: toEditorHtml(defaultValue, dialect),
    editorProps: {
      attributes: {
        class: "prose rx-doc",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label ?? "Text",
        style: `min-height:${minHeight}px`,
      },
      handleKeyDown: (view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          if (editor) openLink(editor);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const v = fromEditor(ed.getJSON() as DocNode, dialect);
      setValue(v);
      onChange?.(v);
    },
  });

  function applyLink() {
    if (!editor) return;
    let url = href.trim();
    if (!url) {
      removeLink();
      return;
    }
    const local = dialect === "page" && url.startsWith("/");
    if (!local && !/^https?:\/\//i.test(url)) url = "https://" + url.replace(/^\/+/, "");
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link")) {
      const shown = href.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
      chain.insertContent({ type: "text", text: shown, marks: [{ type: "link", attrs: { href: url } }] }).run();
    } else {
      chain.setLink({ href: url }).run();
    }
    setLinkOpen(false);
  }

  function removeLink() {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
  }

  const on = (n: string, attrs?: Record<string, unknown>) => Boolean(editor?.isActive(n, attrs));
  const plain = !on("heading") && !on("bulletList") && !on("orderedList");

  return (
    <div
      className="rx"
      onClick={(e) => {
        // Inside a <label>, a click in the text would otherwise press the
        // first button of the toolbar.
        if ((e.target as HTMLElement).closest(".rx-doc")) e.preventDefault();
      }}
    >
      <div className="rx-bar" role="toolbar" aria-label="Formatting">
        <div className="rx-group rx-styles">
          <Btn label="Normal text" on={plain} disabled={!editor} run={() => editor?.chain().focus().setParagraph().run()}>
            Text
          </Btn>
          <Btn label="Heading" on={on("heading", { level: 2 })} disabled={!editor} run={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            Heading
          </Btn>
          <Btn label="Smaller heading" on={on("heading", { level: 3 })} disabled={!editor} run={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>
            Subheading
          </Btn>
        </div>
        <span className="rx-sep" />
        <div className="rx-group">
          <Btn icon label="Bold (Ctrl B)" on={on("bold")} disabled={!editor} run={() => editor?.chain().focus().toggleBold().run()}>
            <svg viewBox="0 0 24 24"><path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" /></svg>
          </Btn>
          <Btn icon label="Italic (Ctrl I)" on={on("italic")} disabled={!editor} run={() => editor?.chain().focus().toggleItalic().run()}>
            <svg viewBox="0 0 24 24"><path d="M14 5h-4M14 19h-4M14 5l-4 14" /></svg>
          </Btn>
          <Btn icon label="Link (Ctrl K)" on={on("link") || linkOpen} disabled={!editor} run={() => editor && openLink(editor)}>
            <svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
          </Btn>
        </div>
        <span className="rx-sep" />
        <div className="rx-group">
          <Btn icon label="Bulleted list" on={on("bulletList")} disabled={!editor} run={() => editor?.chain().focus().toggleBulletList().run()}>
            <svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></svg>
          </Btn>
          {dialect === "prose" ? (
            <Btn icon label="Numbered steps" on={on("orderedList")} disabled={!editor} run={() => editor?.chain().focus().toggleOrderedList().run()}>
              <svg viewBox="0 0 24 24"><path d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5V9M3.5 9h3M3.5 14.5c0-1 .8-1.5 1.6-1.5s1.5.5 1.5 1.3c0 1.2-3 2.2-3 3.7h3" /></svg>
            </Btn>
          ) : null}
        </div>
        <span className="rx-fill" />
        <div className="rx-group">
          <Btn icon label="Undo (Ctrl Z)" disabled={!editor?.can().undo()} run={() => editor?.chain().focus().undo().run()}>
            <svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
          </Btn>
          <Btn icon label="Redo (Ctrl Y)" disabled={!editor?.can().redo()} run={() => editor?.chain().focus().redo().run()}>
            <svg viewBox="0 0 24 24"><path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" /></svg>
          </Btn>
        </div>
      </div>

      {linkOpen ? (
        <div className="rx-link">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
          <input
            ref={linkBox}
            type="text"
            inputMode="url"
            value={href}
            placeholder={dialect === "page" ? "Paste a web address, or /a-page-on-this-site" : "Paste a web address"}
            aria-label="Link address"
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setLinkOpen(false);
                editor?.commands.focus();
              }
            }}
          />
          <button type="button" className="rx-go" onClick={applyLink}>
            {on("link") ? "Update" : "Add link"}
          </button>
          {on("link") ? (
            <button type="button" className="rx-quiet" onClick={removeLink}>
              Remove
            </button>
          ) : null}
          <button type="button" className="rx-quiet" onClick={() => setLinkOpen(false)}>
            Cancel
          </button>
        </div>
      ) : null}

      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div className="prose rx-doc rx-loading" style={{ minHeight }} aria-hidden="true" />
      )}
      <input type="hidden" name={name} value={value} />
    </div>
  );
}

function Btn({
  children,
  label,
  on,
  icon,
  disabled,
  run,
}: {
  children: ReactNode;
  label: string;
  on?: boolean;
  icon?: boolean;
  disabled?: boolean;
  run: () => void;
}) {
  return (
    <button
      type="button"
      className={`${icon ? "rx-ic" : "rx-tx"}${on ? " on" : ""}`}
      title={label}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      // Keep the place in the text while the button is pressed.
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      {children}
    </button>
  );
}
