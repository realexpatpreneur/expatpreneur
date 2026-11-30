import type { SupabaseClient } from "@supabase/supabase-js";

export type InboxThread = {
  id: string;
  name: string;
  avatar: string | null;
  body: string;
  created_at: string;
  unread: boolean;
  mine: boolean;
};

export type InboxRequest = {
  id: string;
  requester_id: string;
  name: string;
  avatar: string | null;
  reason: string | null;
};

// Everything the conversation list needs: one row per person with the
// latest thing said either way, and the requests waiting on this member.
export async function loadInbox(supabase: SupabaseClient, memberId: string) {
  const [{ data: messages }, { data: requests }] = await Promise.all([
    supabase
      .from("messages")
      .select("id, sender_id, recipient_id, body, read_at, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("connection_requests")
      .select("id, requester_id, recipient_id, reason, status, created_at")
      .eq("recipient_id", memberId)
      .eq("status", "pending"),
  ]);

  const latest = new Map<string, { body: string; created_at: string; unread: boolean; mine: boolean }>();
  for (const message of messages ?? []) {
    const other = message.sender_id === memberId ? message.recipient_id : message.sender_id;
    if (!latest.has(other)) {
      latest.set(other, {
        body: message.body,
        created_at: message.created_at,
        unread: message.recipient_id === memberId && !message.read_at,
        mine: message.sender_id === memberId,
      });
    } else if (message.recipient_id === memberId && !message.read_at) {
      latest.get(other)!.unread = true;
    }
  }

  const ids = [...new Set([...latest.keys(), ...(requests ?? []).map((r) => r.requester_id)])];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids)
    : { data: [] as { id: string; full_name: string; avatar_url: string | null }[] };

  const who = (id: string) => people?.find((p) => p.id === id);

  const threads: InboxThread[] = [...latest.entries()].map(([id, t]) => ({
    id,
    name: who(id)?.full_name ?? "A member",
    avatar: who(id)?.avatar_url ?? null,
    ...t,
  }));

  const waiting: InboxRequest[] = (requests ?? []).map((r) => ({
    id: r.id,
    requester_id: r.requester_id,
    name: who(r.requester_id)?.full_name ?? "A member",
    avatar: who(r.requester_id)?.avatar_url ?? null,
    reason: r.reason,
  }));

  return { threads, requests: waiting };
}
