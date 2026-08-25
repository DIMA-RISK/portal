"use client";

import { useTransition } from "react";
import { FileText, Download, Trash2, Loader2, Eye } from "lucide-react";
import { deleteFile } from "../actions";
import { useToast } from "./ToastProvider";
import ShareModal from "./ShareModal";
import type { FileRow, ShareRow } from "../types";

function formatBytes(bytes: number | null) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatDate(value?: string | null, fallbackValue?: string | null) {
  const parsed = new Date(value || fallbackValue || Date.now());
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function FilesTable({
  files,
  sharesByFile,
  ownerEmailByFile,
  downloadPermissionByFile,
  currentUserId,
  onDeleteSuccess,
}: {
  files: FileRow[];
  sharesByFile: Record<string, ShareRow[]>;
  ownerEmailByFile: Record<string, string>;
  downloadPermissionByFile: Record<string, "view" | "download">;
  currentUserId: string;
  onDeleteSuccess?: () => Promise<void> | void;
}) {
  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-card border border-brand/20 bg-card p-12 text-center">
        <FileText size={32} className="text-text/25" />
        <p className="text-[0.82rem] text-text/40">No files yet — upload one to get started.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-card border border-brand/20 bg-card">
      <table className="w-full text-[0.83rem]">
        <thead>
          <tr className="border-b border-brand/14 text-left">
            <th className="px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">Name</th>
            <th className="px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">Owner</th>
            <th className="px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">Size</th>
            <th className="px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">Uploaded</th>
            <th className="px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">Status</th>
            <th className="px-4 py-3 text-right text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {files.map((file, i) => {
            const isOwner = file.owner_id === currentUserId;
            const shares = sharesByFile[file.id] ?? [];
            const canDownload = isOwner || downloadPermissionByFile[file.id] === "download";

            return (
              <tr
                key={file.id}
                className={`transition-colors hover:bg-brand/[0.035] ${
                  i !== files.length - 1 ? "border-b border-brand/[0.07]" : ""
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="shrink-0 text-brand-2" />
                    <span className="truncate text-text">{file.file_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-text/70">
                  {isOwner ? "You" : ownerEmailByFile[file.id] ?? "—"}
                </td>
                <td className="px-4 py-3 text-text/70">{formatBytes(file.size_bytes)}</td>
                <td className="px-4 py-3 text-text/70">{formatDate(file.created_at, file.uploaded_at)}</td>
                <td className="px-4 py-3">
                  {isOwner ? (
                    shares.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-pill border border-brand/22 bg-brand/14 px-2.5 py-0.5 text-[0.7rem] font-semibold text-brand-3">
                        Shared · {shares.length}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-pill border border-brand/14 bg-brand/[0.06] px-2.5 py-0.5 text-[0.7rem] font-semibold text-text/40">
                        Private
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-pill border border-info/22 bg-info/14 px-2.5 py-0.5 text-[0.7rem] font-semibold text-info">
                      {canDownload ? "Shared: Download" : "Shared: View"}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    {canDownload ? (
                      <a
                        href={`/api/files/${file.id}/download`}
                        title="Download"
                        className="flex h-7 w-7 items-center justify-center rounded-ctrl text-text/50 transition-colors hover:bg-brand/10 hover:text-brand-3"
                      >
                        <Download size={15} />
                      </a>
                    ) : (
                      <span
                        title="You only have view access"
                        className="flex h-7 w-7 items-center justify-center rounded-ctrl text-text/25"
                      >
                        <Eye size={15} />
                      </span>
                    )}
                    {isOwner && (
                      <>
                        <ShareModal fileId={file.id} fileName={file.file_name} shares={shares} />
                        <DeleteButton
                          fileId={file.id}
                          fileName={file.file_name}
                          onDeleteSuccess={onDeleteSuccess}
                        />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DeleteButton({
  fileId,
  fileName,
  onDeleteSuccess,
}: {
  fileId: string;
  fileName: string;
  onDeleteSuccess?: () => Promise<void> | void;
}) {
  const [isPending, startTransition] = useTransition();
  const showToast = useToast();

  function handleDelete() {
    if (!confirm(`Delete "${fileName}"? This can't be undone.`)) return;
    startTransition(async () => {
      const result = await deleteFile(fileId);
      if (result?.error) {
        showToast(result.error, "error");
      } else {
        showToast(`Deleted "${fileName}".`);
        await onDeleteSuccess?.();
      }
    });
  }

  return (
    <button
      type="button"
      title="Delete"
      disabled={isPending}
      onClick={handleDelete}
      className="flex h-7 w-7 items-center justify-center rounded-ctrl text-text/50 transition-colors hover:bg-crit/14 hover:text-crit-text disabled:opacity-60"
    >
      {isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={15} />}
    </button>
  );
}
