import Link from "next/link";
import { Av } from "@/components/bits";
import { timeAgo } from "@/lib/member";
import { KIND_WORD, leadPage, type Ask, type Person, type Thing } from "@/lib/pg";
import { Decide } from "./forms";

// One request to join: who, from where, what they said, and the two
// answers. Used on the overview, the requests page and a Pod's own page.
export function AskRow({ ask, person, thing, showThing }: { ask: Ask; person?: Person; thing?: Thing; showThing?: boolean }) {
  const name = person?.full_name ?? "A member";
  return (
    <div className="pgx-ask">
      <div className="pgx-who">
        <Av name={name} src={person?.avatar_url ?? null} />
        <span className="pgx-who-t">
          <b>{name}</b>
          <small>
            {[person?.headline, person?.village ? `${person.village} Village` : null, `asked ${timeAgo(ask.created_at)}`].filter(Boolean).join(" · ")}
          </small>
          {showThing && thing ? (
            <Link className="pgx-for" href={leadPage(thing)}>
              {KIND_WORD[thing.kind]}: {thing.name}
            </Link>
          ) : null}
        </span>
      </div>
      {ask.note ? <p className="pgx-note">{ask.note}</p> : null}
      <div className="pgx-ask-f">
        <Link className="btn btn-ghost btn-sm" href={`/members/${ask.profile_id}`}>
          See their profile
        </Link>
        <Decide requestId={ask.id} />
      </div>
    </div>
  );
}
