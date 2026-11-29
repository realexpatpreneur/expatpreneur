import { subscribeLinks } from "@/lib/calendar";
import { Ic } from "@/components/icon";
import { CopyLink } from "@/app/learning/forms";

// Subscribing a calendar app to a feed of events, so they appear and stay
// up to date without adding each one. Opens onto every app people use.
export function SubscribeMenu({ feedUrl, name, label = "Subscribe" }: { feedUrl: string; name: string; label?: string }) {
  const links = subscribeLinks(feedUrl, name);
  const items: [string, string, string, string][] = [
    ["Google Calendar", links.google, "G", "google"],
    ["Apple Calendar", links.apple, "A", "apple"],
    ["Outlook.com", links.outlook, "O", "outlookcom"],
    ["Office 365", links.office, "O", "office"],
  ];
  return (
    <details className="calmenu calmenu-sub">
      <summary>
        <Ic name="cal" />
        {label}
        <Ic name="chevd" className="ic calmenu-chev" />
      </summary>
      <div className="calmenu-list" role="list">
        <p className="calmenu-note">
          Your events and what is on in your Village appear in your calendar and stay up to date.
        </p>
        {items.map(([text, href, mark, key]) => (
          <a key={text} role="listitem" href={href} target="_blank" rel="noreferrer">
            <span className={`calmenu-mark m-${key}`}>{mark}</span>
            {text}
          </a>
        ))}
        <div className="calmenu-copy">
          <CopyLink url={feedUrl} />
          <small>For any other app. Keep it to yourself: it is your own feed.</small>
        </div>
      </div>
    </details>
  );
}
