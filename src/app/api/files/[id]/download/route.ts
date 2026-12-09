import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: file, error } = await supabase
    .from("portal_files")
    .select("id, owner_id, storage_path, file_name")
    .eq("id", id)
    .single();

  if (error || !file) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  if (file.owner_id !== user.id) {
    const { data: share } = await supabase
      .from("file_shares")
      .select("permission")
      .eq("file_id", id)
      .eq("shared_with_user_id", user.id)
      .maybeSingle();

    if (!share || share.permission !== "download") {
      return NextResponse.json(
        { error: "You only have view access to this file." },
        { status: 403 },
      );
    }
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("company-files")
    .createSignedUrl(file.storage_path, 60, { download: file.file_name });

  if (signError || !signed) {
    return NextResponse.json(
      { error: signError?.message ?? "Could not generate download link." },
      { status: 500 },
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
