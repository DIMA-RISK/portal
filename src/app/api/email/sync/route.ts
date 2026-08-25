import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { createClient } from "@/lib/supabase/server";
import {
  getSitegroundImapConfig,
  normalizeAddressEntries,
  sanitizeAttachmentName,
} from "@/lib/email";

export const runtime = "nodejs";

export async function GET() {
  return POST();
}

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = getSitegroundImapConfig();

  if (!config.user || !config.pass) {
    return NextResponse.json(
      { error: "SiteGround IMAP credentials are not configured." },
      { status: 500 },
    );
  }

  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.secure,
    tls: { rejectUnauthorized: false },
    auth: { user: config.user, pass: config.pass },
    logger: false,
  });

  try {
    await client.connect();

    let syncedCount = 0;
    const folders = ["INBOX"];

    for (const folderName of folders) {
      await client.mailboxOpen(folderName);
      const messageUids = await client.search({ seen: false }, { uid: true });

      if (!Array.isArray(messageUids)) {
        continue;
      }

      for (const uid of messageUids) {
        const message = await client.fetchOne(uid, {
          uid: true,
          source: true,
          envelope: true,
          flags: true,
        });

        if (!message || !message.source) {
          continue;
        }

        const parsed = await simpleParser(message.source as Buffer);
        const fromEntries = normalizeAddressEntries(parsed.from);
        const toEntries = normalizeAddressEntries(parsed.to);
        const ccEntries = normalizeAddressEntries(parsed.cc);
        const bccEntries = normalizeAddressEntries(parsed.bcc);
        const subject = parsed.subject || "(no subject)";
        const senderName = fromEntries[0]?.name || "Unknown sender";
        const senderEmail = fromEntries[0]?.address || "unknown@dimarisk.com";
        const messageDate = parsed.date || new Date();
        const bodyText = parsed.text || "";
        const bodyHtml = parsed.html || null;
        const threadId = parsed.messageId || `${user.id}:${uid}:${folderName}`;

        const payload = {
          user_id: user.id,
          folder: "inbox",
          thread_id: threadId,
          imap_uid: Number(uid),
          message_id: parsed.messageId || null,
          sender_name: senderName,
          sender_email: senderEmail,
          recipients: JSON.stringify(
            toEntries.map((entry) => ({ name: entry.name, address: entry.address })),
          ),
          cc: JSON.stringify(ccEntries.map((entry) => ({ name: entry.name, address: entry.address }))),
          bcc: JSON.stringify(bccEntries.map((entry) => ({ name: entry.name, address: entry.address }))),
          subject,
          preview: bodyText.trim().slice(0, 240) || "(no preview)",
          body_html: bodyHtml,
          body_text: bodyText,
          seen: Array.isArray(message.flags) ? message.flags.includes("\\Seen") : false,
          received_at: messageDate.toISOString(),
          sent_at: messageDate.toISOString(),
          raw_headers: JSON.stringify(parsed.headers || {}),
        };

        const { data: insertedEmail, error: emailError } = await supabase
          .from("emails")
          .upsert(payload, { onConflict: "user_id,imap_uid,folder" })
          .select("id")
          .single();

        if (emailError) {
          continue;
        }

        if (parsed.attachments?.length) {
          for (const attachment of parsed.attachments) {
            const displayName = attachment.filename || "attachment";
            const safeName = sanitizeAttachmentName(displayName);
            const buffer = Buffer.isBuffer(attachment.content)
              ? attachment.content
              : Buffer.from(attachment.content ?? "");
            const storagePath = `${user.id}/email-${insertedEmail.id}-${safeName}`;

            const { error: uploadError } = await supabase.storage
              .from("company-files")
              .upload(storagePath, buffer, {
                contentType: attachment.contentType || "application/octet-stream",
                upsert: true,
              });

            if (!uploadError) {
              await supabase.from("email_attachments").insert({
                email_id: insertedEmail.id,
                file_name: displayName,
                storage_path: storagePath,
                mime_type: attachment.contentType || null,
                size_bytes: buffer.length,
              });
            }
          }
        }

        if (!Array.isArray(message.flags) || !message.flags.includes("\\Seen")) {
          await client.messageFlagsAdd(uid, ["\\Seen"], { uid: true });
        }

        syncedCount += 1;
      }
    }

    return NextResponse.json({ success: true, synced: syncedCount });
  } finally {
    await client.logout().catch(() => undefined);
  }
}
