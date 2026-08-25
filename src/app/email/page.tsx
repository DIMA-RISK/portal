import Link from "next/link";
import { Search, Mail, Inbox, Send, FileText, Trash2, FolderOpen, Paperclip, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/dal";
import SaveAttachmentButton from "./_components/SaveAttachmentButton";
const folders = [
  { key: "inbox", label: "Inbox", icon: Inbox },
  { key: "sent", label: "Sent", icon: Send },
  { key: "drafts", label: "Drafts", icon: FileText },
  { key: "trash", label: "Trash", icon: Trash2 },
] as const;

export default async function EmailPage({
  searchParams,
}: {
  searchParams?: Promise<{ folder?: string; q?: string; from?: string; subject?: string; fromDate?: string; toDate?: string }>;
}) {
  const user = await requireUser();
  const supabase = await createClient();
  const params = (await searchParams) ?? {};
  const folder = (params.folder || "inbox").toLowerCase();
  const query = (params.q || "").trim();
  const fromFilter = (params.from || "").trim();
  const subjectFilter = (params.subject || "").trim();
  const fromDate = params.fromDate || "";
  const toDate = params.toDate || "";

  let emailQuery = supabase.from("emails").select("*").eq("user_id", user.id).eq("folder", folder).order("received_at", { ascending: false });

  if (query) {
    emailQuery = emailQuery.or(`sender_email.ilike.%${query}%,subject.ilike.%${query}%`);
  }
  if (fromFilter) {
    emailQuery = emailQuery.ilike("sender_email", `%${fromFilter}%`);
  }
  if (subjectFilter) {
    emailQuery = emailQuery.ilike("subject", `%${subjectFilter}%`);
  }
  if (fromDate) {
    emailQuery = emailQuery.gte("received_at", fromDate);
  }
  if (toDate) {
    emailQuery = emailQuery.lte("received_at", toDate);
  }

  const { data: emails } = await emailQuery;

  const ids = (emails ?? []).map((email) => email.id);
  const { data: attachments } = ids.length
    ? await supabase.from("email_attachments").select("*").in("email_id", ids)
    : { data: [] };

  const attachmentMap = new Map<string, Array<{ id: string; file_name: string; storage_path: string; mime_type: string | null; size_bytes: number | null }>>();
  for (const attachment of attachments ?? []) {
    const list = attachmentMap.get(attachment.email_id) ?? [];
    list.push(attachment);
    attachmentMap.set(attachment.email_id, list);
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.35rem] font-bold text-text">Email</h1>
          <p className="text-[0.82rem] text-text/50">SiteGround inbox and sent mail.</p>
        </div>
        <Link
          href="/email/compose"
          className="rounded-ctrl bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover"
        >
          Compose
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="rounded-card border border-brand/20 bg-card p-3">
          <div className="mb-3 flex items-center gap-2 px-2 py-1">
            <FolderOpen size={16} className="text-brand-2" />
            <span className="text-[0.72rem] font-semibold uppercase tracking-wider text-text/50">Folders</span>
          </div>
          <nav className="space-y-1">
            {folders.map(({ key, label, icon: Icon }) => {
              const active = folder === key;
              return (
                <Link
                  key={key}
                  href={`/email?${new URLSearchParams({ ...(params ?? {}), folder: key }).toString()}`}
                  className={`flex w-full items-center justify-between rounded-ctrl px-3 py-2 text-sm transition ${
                    active ? "bg-brand/14 text-brand-3" : "text-text/70 hover:bg-brand/[0.05]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={15} />
                    {label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <section className="rounded-card border border-brand/20 bg-card p-4">
          <form className="mb-5 grid gap-3 rounded-ctrl border border-brand/15 bg-chrome/50 p-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex items-center gap-2 rounded-ctrl border border-brand/15 bg-card px-3 py-2 text-sm text-text/70">
              <Search size={15} className="text-text/40" />
              <input
                name="q"
                defaultValue={query}
                placeholder="Search sender or subject"
                className="w-full bg-transparent outline-none placeholder:text-text/30"
              />
            </div>
            <input name="from" defaultValue={fromFilter} placeholder="Sender" className="rounded-ctrl border border-brand/15 bg-card px-3 py-2 text-sm outline-none" />
            <input name="subject" defaultValue={subjectFilter} placeholder="Subject" className="rounded-ctrl border border-brand/15 bg-card px-3 py-2 text-sm outline-none" />
            <input name="fromDate" defaultValue={fromDate} type="date" className="rounded-ctrl border border-brand/15 bg-card px-3 py-2 text-sm outline-none" />
            <input name="toDate" defaultValue={toDate} type="date" className="rounded-ctrl border border-brand/15 bg-card px-3 py-2 text-sm outline-none" />
            <input type="hidden" name="folder" value={folder} />
            <button type="submit" className="rounded-ctrl bg-brand px-3 py-2 text-sm font-medium text-white md:col-span-1 md:mt-0">
              Apply
            </button>
          </form>

          <div className="space-y-3">
            {(!emails || emails.length === 0) && (
              <div className="rounded-ctrl border border-dashed border-brand/20 px-6 py-10 text-center text-sm text-text/50">
                No messages in {folder}.
              </div>
            )}

            {(emails ?? []).map((email) => {
              const threadAttachments = attachmentMap.get(email.id) ?? [];
              return (
                <article key={email.id} className="rounded-ctrl border border-brand/15 bg-chrome/30 p-4">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="text-brand-2" />
                      <span className="font-medium text-text">{email.sender_name || email.sender_email}</span>
                    </div>
                    <span className="text-[0.72rem] text-text/50">{new Date(email.received_at || email.sent_at || Date.now()).toLocaleString()}</span>
                  </div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-base font-semibold text-text">{email.subject || "(no subject)"}</p>
                    {email.seen ? null : <span className="h-2.5 w-2.5 rounded-full bg-brand"></span>}
                  </div>
                  <p className="mb-3 line-clamp-3 text-sm text-text/70">{email.preview || "No preview available."}</p>
                  {threadAttachments.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {threadAttachments.map((attachment) => (
                        <div key={attachment.id} className="flex items-center gap-2 rounded-pill border border-brand/15 bg-brand/[0.04] px-2.5 py-1 text-[0.72rem] text-text/70">
                          <Paperclip size={12} />
                          <span className="truncate max-w-[170px]">{attachment.file_name}</span>
                          <a href={`/api/email/attachments/${attachment.id}/download`} className="text-brand-3 hover:underline">
                            <Download size={12} />
                          </a>
                          <SaveAttachmentButton attachmentId={attachment.id} />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-[0.72rem] text-text/50">
                    <span>{email.folder}</span>
                    <span>Thread: {email.thread_id || "n/a"}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
