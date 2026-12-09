"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Paperclip, Send, UploadCloud, FileText } from "lucide-react";

export default function ComposePage() {
  const [files, setFiles] = useState<Array<{ id: string; file_name: string; storage_path: string }>>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadFiles() {
      const response = await fetch("/api/files");
      if (!response.ok) return;
      const payload = await response.json();
      setFiles(payload.files ?? []);
    }
    void loadFiles();
  }, []);

  async function handleSubmit(formData: FormData) {
    const response = await fetch("/api/email/send", {
      method: "POST",
      body: formData,
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error || "Unable to send email.");
      return;
    }
    setMessage("Email sent successfully.");
    const form = document.getElementById("compose-form") as HTMLFormElement | null;
    form?.reset();
    setSelectedIds([]);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/email" className="inline-flex items-center gap-2 text-text/70 hover:text-text">
            <ArrowLeft size={16} />
            Back to inbox
          </Link>
        </div>
      </div>

      <form
        id="compose-form"
        action={(formData) => {
          startTransition(() => {
            void handleSubmit(formData);
          });
        }}
        className="rounded-card border border-brand/20 bg-card p-5"
      >
        <div className="mb-4 flex items-center gap-2 text-lg font-semibold text-text">
          <Send size={18} className="text-brand-2" />
          New message
        </div>

        <div className="grid gap-4">
          <label className="grid gap-1 text-sm text-text/70">
            To
            <input name="to" required className="rounded-ctrl border border-brand/15 bg-chrome px-3 py-2 text-sm outline-none" placeholder="user@example.com" />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1 text-sm text-text/70">
              CC
              <input name="cc" className="rounded-ctrl border border-brand/15 bg-chrome px-3 py-2 text-sm outline-none" placeholder="cc@example.com" />
            </label>
            <label className="grid gap-1 text-sm text-text/70">
              BCC
              <input name="bcc" className="rounded-ctrl border border-brand/15 bg-chrome px-3 py-2 text-sm outline-none" placeholder="bcc@example.com" />
            </label>
          </div>

          <label className="grid gap-1 text-sm text-text/70">
            Subject
            <input name="subject" className="rounded-ctrl border border-brand/15 bg-chrome px-3 py-2 text-sm outline-none" placeholder="Subject" />
          </label>

          <label className="grid gap-1 text-sm text-text/70">
            Message
            <textarea name="body" rows={8} className="rounded-ctrl border border-brand/15 bg-chrome px-3 py-2 text-sm outline-none" placeholder="Write your message..." />
          </label>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-ctrl border border-brand/15 bg-chrome p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-text/80">
                <UploadCloud size={16} className="text-brand-2" />
                Attach local files
              </div>
              <input type="file" name="attachments" multiple className="block w-full text-sm text-text/70 file:mr-3 file:rounded-ctrl file:border-0 file:bg-brand file:px-3 file:py-2 file:text-sm file:font-medium file:text-white" />
            </div>

            <div className="rounded-ctrl border border-brand/15 bg-chrome p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-text/80">
                <FileText size={16} className="text-brand-2" />
                Attach from My Files
              </div>
              <div className="space-y-2">
                {files.length === 0 && <p className="text-xs text-text/50">No files in My Files yet.</p>}
                {files.map((file) => {
                  const checked = selectedIds.includes(file.id);
                  return (
                    <label key={file.id} className="flex cursor-pointer items-center justify-between gap-2 rounded-ctrl border border-brand/10 px-2 py-1.5 text-sm text-text/70 hover:bg-brand/[0.04]">
                      <span className="truncate">{file.file_name}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          setSelectedIds((current) =>
                            event.target.checked
                              ? [...current, file.id]
                              : current.filter((id) => id !== file.id),
                          );
                        }}
                        className="h-4 w-4"
                      />
                    </label>
                  );
                })}
              </div>
              {selectedIds.map((id) => (
                <input key={id} type="hidden" name="selectedFileIds" value={id} />
              ))}
            </div>
          </div>

          {message && <p className="text-sm text-brand-3">{message}</p>}

          <div className="flex justify-end">
            <button type="submit" disabled={isPending} className="rounded-ctrl bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
              {isPending ? "Sending..." : "Send"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
