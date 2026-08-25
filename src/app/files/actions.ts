"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/dal";

type ActionResult = { error?: string } | void;

export async function deleteFile(fileId: string): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: file, error: fetchError } = await supabase
    .from("portal_files")
    .select("id, owner_id, storage_path")
    .eq("id", fileId)
    .single();

  if (fetchError || !file) {
    return { error: "File not found." };
  }
  if (file.owner_id !== user.id) {
    return { error: "Only the file owner can delete this file." };
  }

  await supabase.storage.from("company-files").remove([file.storage_path]);

  const { error: deleteError } = await supabase.from("portal_files").delete().eq("id", fileId);
  if (deleteError) {
    return { error: deleteError.message };
  }

  revalidatePath("/files");
}

export async function shareFileByEmail(
  fileId: string,
  email: string,
  permission: "view" | "download",
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: file, error: fetchError } = await supabase
    .from("portal_files")
    .select("id, owner_id")
    .eq("id", fileId)
    .single();

  if (fetchError || !file) {
    return { error: "File not found." };
  }
  if (file.owner_id !== user.id) {
    return { error: "Only the file owner can share this file." };
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    return { error: "Enter an email address." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .ilike("email", trimmedEmail)
    .maybeSingle();

  if (profileError) {
    return { error: profileError.message };
  }
  if (!profile) {
    return { error: `No user found with the email "${trimmedEmail}".` };
  }
  if (profile.id === user.id) {
    return { error: "You can't share a file with yourself." };
  }

  const { error: shareError } = await supabase.from("file_shares").upsert(
    {
      file_id: fileId,
      shared_with_user_id: profile.id,
      shared_by_user_id: user.id,
      permission,
    },
    { onConflict: "file_id,shared_with_user_id" },
  );

  if (shareError) {
    return { error: shareError.message };
  }

  revalidatePath("/files");
}

export async function unshareFile(shareId: string): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();

  const { error } = await supabase.from("file_shares").delete().eq("id", shareId);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/files");
}
