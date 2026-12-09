import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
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

  const { data: attachment, error } = await supabase
    .from("email_attachments")
    .select("id, file_name, storage_path, email_id")
    .eq("id", id)
    .single();

  if (error || !attachment) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const { data: email, error: emailError } = await supabase
    .from("emails")
    .select("user_id")
    .eq("id", attachment.email_id)
    .single();

  if (emailError || !email || email.user_id !== user.id) {
    return NextResponse.json({ error: "You cannot access this attachment." }, { status: 403 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("company-files")
    .createSignedUrl(attachment.storage_path, 60, { download: attachment.file_name });

  if (signError || !signed) {
    return NextResponse.json(
      { error: signError?.message ?? "Unable to create a signed attachment URL." },
      { status: 500 },
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
