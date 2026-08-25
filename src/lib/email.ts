import nodemailer from "nodemailer";

export type EmailFolder = "inbox" | "sent" | "drafts" | "trash";

export function getSitegroundImapConfig() {
  return {
    host: process.env.SITEGROUND_IMAP_HOST || "mail.dimarisk.com",
    port: Number(process.env.SITEGROUND_IMAP_PORT || 993),
    secure: true,
    user: process.env.SITEGROUND_IMAP_USER || "",
    pass: process.env.SITEGROUND_IMAP_PASSWORD || "",
  };
}

export function getSitegroundSmtpConfig() {
  return {
    host: process.env.SITEGROUND_SMTP_HOST || "mail.dimarisk.com",
    port: Number(process.env.SITEGROUND_SMTP_PORT || 465),
    secure: true,
    user: process.env.SITEGROUND_SMTP_USER || "",
    pass: process.env.SITEGROUND_SMTP_PASSWORD || "",
  };
}

export function createEmailTransport() {
  const config = getSitegroundSmtpConfig();

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

export function normalizeFolderName(folder: string | null | undefined): EmailFolder {
  switch ((folder || "inbox").toLowerCase()) {
    case "sent":
      return "sent";
    case "drafts":
      return "drafts";
    case "trash":
      return "trash";
    default:
      return "inbox";
  }
}

export function sanitizeAttachmentName(fileName: string) {
  return fileName
    .replace(/[\\/]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "attachment";
}

export function parseRecipients(value: FormDataEntryValue | null | undefined) {
  const raw = String(value ?? "").trim();
  if (!raw) return [];
  return raw
    .split(/[;,]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function normalizeAddressEntries(value: unknown): Array<{ name?: string; address?: string }> {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.flatMap((entry) => normalizeAddressEntries(entry));
  }

  if (typeof value === "object") {
    const item = value as { value?: unknown; name?: string | null; address?: string | null };

    if (item && "value" in item && item.value) {
      return normalizeAddressEntries(item.value);
    }

    if (typeof item.address === "string" || typeof item.name === "string") {
      return [
        {
          name: typeof item.name === "string" ? item.name : undefined,
          address: typeof item.address === "string" ? item.address : undefined,
        },
      ].filter((entry) => !!entry.address);
    }
  }

  return [];
}

export function getMessagePreview(text: string | null | undefined) {
  const normalized = (text ?? "").replace(/\s+/g, " ").trim();
  return normalized.length > 220 ? `${normalized.slice(0, 220)}…` : normalized;
}
