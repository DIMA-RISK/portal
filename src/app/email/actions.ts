"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/dal";

export async function saveEmailAttachmentToFiles(attachmentId: string) {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: attachment, error: attachmentError } = await supabase
    .from("email_attachments")
    .select("id, file_name, storage_path, mime_type, size_bytes")
    .eq("id", attachmentId)
    .single();

  if (attachmentError || !attachment) {
    return { error: "Attachment not found." };
  }

  const { data: existing } = await supabase
    .from("portal_files")
    .select("id")
    .eq("owner_id", user.id)
    .eq("storage_path", attachment.storage_path)
    .maybeSingle();

  if (existing) {
    return { error: "This attachment is already saved in My Files." };
  }

  const { error: insertError } = await supabase.from("portal_files").insert({
    owner_id: user.id,
    file_name: attachment.file_name,
    storage_path: attachment.storage_path,
    size: attachment.size_bytes ?? 0,
    size_bytes: attachment.size_bytes,
    mime_type: attachment.mime_type,
  });

  if (insertError) {
    return { error: insertError.message };
  }

  revalidatePath("/email");
  revalidatePath("/files");

  return { success: true };
}
