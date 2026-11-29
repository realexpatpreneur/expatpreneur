import { calendarLinks, type CalendarEvent } from "@/lib/calendar";
import { Ic } from "@/components/icon";

// "Add to calendar", opening onto every calendar people use. Works without
// any script: a details element that opens a short list.
export function CalendarMenu({ event, ics, className = "" }: { event: CalendarEvent; ics: string; className?: string }) {
  const links = calendarLinks(event);
  const items: [string, string, string, boolean][] = [
    ["Google Calendar", links.google, "G", true],
    ["Apple Calendar", ics, "A", false],
    ["Outlook.com", links.outlook, "O", true],
    ["Office 365", links.office, "O", true],
    ["Yahoo Calendar", links.yahoo, "Y", true],
    ["Other apps (.ics file)", ics, ".", false],
  ];
  return (
    <details className={`calmenu ${className}`}>
      <summary>
        <Ic name="cal" />
        Add to calendar
        <Ic name="chevd" className="ic calmenu-chev" />
      </summary>
      <div className="calmenu-list" role="list">
        {items.map(([label, href, mark, external]) => (
          <a
            key={label}
            role="listitem"
            href={href}
            {...(external ? { target: "_blank", rel: "noreferrer" } : { download: true })}
          >
            <span className={`calmenu-mark m-${label.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "")}`}>{mark}</span>
            {label}
          </a>
        ))}
      </div>
    </details>
  );
}
