import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createEmailTransport, getMessagePreview, parseRecipients, sanitizeAttachmentName } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const toRaw = String(formData.get("to") ?? "").trim();
  const ccRaw = String(formData.get("cc") ?? "").trim();
  const bccRaw = String(formData.get("bcc") ?? "").trim();
  const subject = String(formData.get("subject") ?? "(no subject)").trim();
  const body = String(formData.get("body") ?? "");
  const threadId = String(formData.get("thread_id") || crypto.randomUUID());

  const recipients = parseRecipients(formData.get("to"));

  if (!recipients.length) {
    return NextResponse.json({ error: "Add at least one recipient." }, { status: 400 });
  }

  const transport = createEmailTransport();
  const localFiles = formData.getAll("attachments");
  const selectedFileIds = formData.getAll("selectedFileIds").flatMap((value) =>
    String(value)
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean),
  );

  const attachments: { filename: string; content: Buffer; contentType?: string }[] = [];
  const uploadedAttachmentRows: Array<{ email_id: string; file_name: string; storage_path: string; mime_type: string | null; size_bytes: number | null }> = [];

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const senderName = profile?.full_name || user.email || "DIMA User";
  const senderAddress = user.email || "noreply@dimarisk.com";

  for (const file of localFiles) {
    if (!(file instanceof File)) continue;

    const buffer = Buffer.from(await file.arrayBuffer());
    attachments.push({
      filename: file.name,
      content: buffer,
      contentType: file.type || "application/octet-stream",
    });
  }

  let emailId: string | null = null;

  const { data: emailInsert, error: emailError } = await supabase
    .from("emails")
    .insert({
      user_id: user.id,
      folder: "sent",
      thread_id: threadId,
      message_id: crypto.randomUUID(),
      sender_name: senderName,
      sender_email: senderAddress,
      recipients: JSON.stringify(recipients.map((recipient) => ({ address: recipient }))),
      cc: JSON.stringify(parseRecipients(formData.get("cc")).map((recipient) => ({ address: recipient }))),
      bcc: JSON.stringify(parseRecipients(formData.get("bcc")).map((recipient) => ({ address: recipient }))),
      subject,
      preview: getMessagePreview(body),
      body_html: body,
      body_text: body,
      seen: true,
      sent_at: new Date().toISOString(),
      received_at: new Date().toISOString(),
      raw_headers: JSON.stringify({
        from: senderAddress,
        to: recipients,
        cc: parseRecipients(formData.get("cc")),
        bcc: parseRecipients(formData.get("bcc")),
      }),
    })
    .select("id")
    .single();

  if (emailError || !emailInsert) {
    return NextResponse.json({ error: emailError?.message || "Could not save sent email." }, { status: 500 });
  }

  emailId = emailInsert.id;

  if (selectedFileIds.length > 0) {
    const { data: selectedFiles } = await supabase
      .from("portal_files")
      .select("id, file_name, storage_path, mime_type, size_bytes")
      .in("id", selectedFileIds)
      .eq("owner_id", user.id);

    for (const selectedFile of selectedFiles ?? []) {
      const { data: blob } = await supabase.storage
        .from("company-files")
        .download(selectedFile.storage_path);

      if (!blob) continue;

      const arrayBuffer = await blob.arrayBuffer();
      attachments.push({
        filename: selectedFile.file_name,
        content: Buffer.from(arrayBuffer),
        contentType: selectedFile.mime_type || "application/octet-stream",
      });

      uploadedAttachmentRows.push({
        email_id: emailInsert.id,
        file_name: selectedFile.file_name,
        storage_path: selectedFile.storage_path,
        mime_type: selectedFile.mime_type,
        size_bytes: selectedFile.size_bytes,
      });
    }
  }

  for (const localFile of localFiles) {
    if (!(localFile instanceof File)) continue;

    const storagePath = `${user.id}/email-${emailInsert.id}-${sanitizeAttachmentName(localFile.name)}`;
    const inlineBuffer = Buffer.from(await localFile.arrayBuffer());

    const { error: uploadError } = await supabase.storage.from("company-files").upload(storagePath, inlineBuffer, {
      contentType: localFile.type || "application/octet-stream",
      upsert: true,
    });

    if (!uploadError) {
      uploadedAttachmentRows.push({
        email_id: emailInsert.id,
        file_name: localFile.name,
        storage_path: storagePath,
        mime_type: localFile.type || null,
        size_bytes: inlineBuffer.length,
      });
    }
  }

  if (uploadedAttachmentRows.length > 0) {
    await supabase.from("email_attachments").upsert(uploadedAttachmentRows, { onConflict: "email_id,file_name,storage_path" });
  }

  const info = await transport.sendMail({
    from: `${senderName} <${senderAddress}>`,
    to: recipients.join(", "),
    cc: ccRaw || undefined,
    bcc: bccRaw || undefined,
    subject,
    html: body,
    text: body,
    attachments,
  });

  await supabase.from("emails").update({ message_id: info.messageId }).eq("id", emailInsert.id);

  return NextResponse.json({
    success: true,
    emailId: emailInsert.id,
    messageId: info.messageId,
  });
}
