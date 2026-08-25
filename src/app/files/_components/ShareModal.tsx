"use client";

import { useState, useTransition } from "react";
import { Share2, X, Trash2, Loader2 } from "lucide-react";
import { shareFileByEmail, unshareFile } from "../actions";
import { useToast } from "./ToastProvider";
import type { ShareRow } from "../types";

export default function ShareModal({
  fileId,
  fileName,
  shares,
}: {
  fileId: string;
  fileName: string;
  shares: ShareRow[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"view" | "download">("view");
  const [isPending, startTransition] = useTransition();
  const showToast = useToast();

  function handleShare(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await shareFileByEmail(fileId, email, permission);
      if (result?.error) {
        showToast(result.error, "error");
      } else {
        showToast(`Shared "${fileName}" with ${email}.`);
        setEmail("");
      }
    });
  }

  function handleUnshare(shareId: string, sharedEmail: string) {
    startTransition(async () => {
      const result = await unshareFile(shareId);
      if (result?.error) {
        showToast(result.error, "error");
      } else {
        showToast(`Removed access for ${sharedEmail}.`);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        title="Share"
        onClick={() => setIsOpen(true)}
        className="flex h-7 w-7 items-center justify-center rounded-ctrl text-text/50 transition-colors hover:bg-brand/10 hover:text-brand-3"
      >
        <Share2 size={15} />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,8,20,0.75)] backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="animate-drop-in w-full max-w-[480px] rounded-card border border-brand/28 bg-card p-6 shadow-[0_16px_48px_rgba(0,0,0,0.6)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[1rem] font-semibold text-text">Share file</h2>
                <p className="mt-0.5 truncate text-[0.78rem] text-text/50">{fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-ctrl text-text/50 hover:bg-brand/10 hover:text-text"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleShare} className="mb-5 flex flex-wrap items-end gap-2">
              <div className="flex min-w-[180px] flex-1 flex-col gap-1.5">
                <label className="text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="colleague@dima.com"
                  className="rounded-ctrl border border-brand/22 bg-canvas/55 px-3 py-2 text-[0.82rem] text-text placeholder:text-text/30 focus:border-brand focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
                  Permission
                </label>
                <select
                  value={permission}
                  onChange={(e) => setPermission(e.target.value as "view" | "download")}
                  className="appearance-none rounded-ctrl border border-brand/22 bg-canvas/55 px-3 py-2 text-[0.82rem] text-text focus:border-brand focus:outline-none"
                >
                  <option value="view">View</option>
                  <option value="download">Download</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-1.5 rounded-ctrl bg-brand px-3.5 py-2 text-[0.8rem] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {isPending && <Loader2 size={13} className="animate-spin" />}
                Share
              </button>
            </form>

            <div className="border-t border-brand/14 pt-4">
              <p className="mb-2 text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
                Shared with
              </p>
              {shares.length === 0 ? (
                <p className="text-[0.8rem] text-text/40">Not shared with anyone yet.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {shares.map((share) => (
                    <li
                      key={share.id}
                      className="flex items-center justify-between rounded-ctrl border border-brand/14 bg-canvas/40 px-3 py-2"
                    >
                      <div className="flex flex-col">
                        <span className="text-[0.82rem] text-text">{share.shared_with_email}</span>
                        <span className="text-[0.68rem] uppercase tracking-wide text-text/40">
                          {share.permission}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleUnshare(share.id, share.shared_with_email)}
                        title="Remove access"
                        className="flex h-7 w-7 items-center justify-center rounded-ctrl text-text/40 transition-colors hover:bg-crit/14 hover:text-crit-text disabled:opacity-60"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
