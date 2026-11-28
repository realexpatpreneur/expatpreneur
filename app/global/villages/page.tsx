import { Flag } from "@/components/admin-bits";
import { PageTop, Monogram } from "@/components/tile";
import { EditList, EditRow, AddPanel } from "@/components/edit-row";
import { createClient } from "@/lib/supabase/server";
import { VillageForm } from "../forms";
import { say, villageStatusLabel } from "@/lib/labels";

export default async function GlobalVillagesPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const supabase = await createClient();

  // Not a star. 0076 took the table wide grant off villages and gave
  // back a named list without the Local Admin's own notes, which live in
  // the village_settings view now, so a star is a permission error and
  // this table came back empty with three Villages in it. These are the
  // granted columns, and the form beside the table uses all of them.
  const { data: villages } = await supabase
    .from("villages")
    .select(
      "id, slug, name, city, country, timezone, status, summary, cover_url, launched_on, currency, paid_launch_on, created_at, updated_at"
    )
    .order("name");

  return (
    <>
      <PageTop
        title="Villages"
        lead="A Village opens where there are enough members, a shared language and someone to run it."
        action={
          <AddPanel label="New Village">
            <VillageForm />
          </AddPanel>
        }
      />
      {done ? <Flag ok>Saved.</Flag> : null}

      <p className="ed-count">{(villages ?? []).length} Villages</p>
      <EditList>
        {(villages ?? []).map((village) => (
          <EditRow
            key={village.id}
            mark={
              village.cover_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img className="tile-mark" src={village.cover_url} alt="" />
              ) : (
                <Monogram name={village.name} />
              )
            }
            title={village.name}
            meta={[village.city, village.country, village.timezone].filter(Boolean).join(" · ")}
            status={
              <span className={`ed-status ${village.status === "open" ? "on" : "off"}`}>
                {say(villageStatusLabel, village.status)}
              </span>
            }
          >
            <VillageForm village={village} />
          </EditRow>
        ))}
      </EditList>
      <p className="muted small" style={{ marginTop: 16 }}>
        Before a Village opens: two Local Admins, a first Circle Host, a WhatsApp announcement group and a Village page.
      </p>
    </>
  );
}