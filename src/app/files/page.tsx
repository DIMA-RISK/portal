import { requireUser } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import FilesTableContainer from "./_components/FilesTableContainer";
import type { FileRow, ShareRow } from "./types";

export default async function FilesPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const [{ data: files }, { data: myShares }, { data: sharesCreatedByMe }] = await Promise.all([
    supabase
      .from("portal_files")
      .select("*")
      .eq("owner_id", user.id)
      .order("uploaded_at", { ascending: false }),
    supabase.from("file_shares").select("file_id, permission").eq("shared_with_user_id", user.id),
    supabase
      .from("file_shares")
      .select("id, file_id, permission, shared_at, shared_with_user_id")
      .eq("shared_by_user_id", user.id),
  ]);

  const fileRows = (files ?? []) as FileRow[];
  const sharesCreated = sharesCreatedByMe ?? [];

  const profileIds = new Set<string>();
  sharesCreated.forEach((s) => profileIds.add(s.shared_with_user_id));
  fileRows.forEach((f) => {
    if (f.owner_id !== user.id) profileIds.add(f.owner_id);
  });

  const { data: profiles } =
    profileIds.size > 0
      ? await supabase.from("profiles").select("id, email").in("id", Array.from(profileIds))
      : { data: [] };

  const emailById = new Map((profiles ?? []).map((p) => [p.id, p.email as string]));

  const sharesByFile: Record<string, ShareRow[]> = {};
  for (const share of sharesCreated) {
    const row: ShareRow = {
      id: share.id,
      file_id: share.file_id,
      permission: share.permission,
      shared_at: share.shared_at,
      shared_with_user_id: share.shared_with_user_id,
      shared_with_email: emailById.get(share.shared_with_user_id) ?? "Unknown",
    };
    (sharesByFile[share.file_id] ??= []).push(row);
  }

  const ownerEmailByFile: Record<string, string> = {};
  const downloadPermissionByFile: Record<string, "view" | "download"> = {};
  fileRows.forEach((f) => {
    if (f.owner_id !== user.id) {
      ownerEmailByFile[f.id] = emailById.get(f.owner_id) ?? "Unknown";
    }
  });
  (myShares ?? []).forEach((s) => {
    downloadPermissionByFile[s.file_id] = s.permission;
  });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-[1.35rem] font-bold text-text">Files</h1>
        <p className="text-[0.82rem] text-text/50">Upload documents and share them with your team.</p>
      </div>

      <FilesTableContainer
        initialFiles={fileRows}
        sharesByFile={sharesByFile}
        ownerEmailByFile={ownerEmailByFile}
        downloadPermissionByFile={downloadPermissionByFile}
        currentUserId={user.id}
      />
    </div>
  );
}
