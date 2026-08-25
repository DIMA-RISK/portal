"use client";

import { useRef, useState } from "react";
import { UploadCloud, Loader2 } from "lucide-react";
import { useToast } from "./ToastProvider";

export default function UploadZone({
  onUploadSuccess,
}: {
  onUploadSuccess?: () => Promise<void> | void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const showToast = useToast();

  async function uploadFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    setIsUploading(true);
    let hasSuccessfulUpload = false;
    try {
      for (const file of Array.from(fileList)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/files", { method: "POST", body: formData });
        const body = await res.json();

        if (!res.ok) {
          showToast(body.error ?? `Failed to upload "${file.name}".`, "error");
        } else {
          showToast(`Uploaded "${file.name}".`);
          hasSuccessfulUpload = true;
        }
      }

      if (hasSuccessfulUpload) {
        await onUploadSuccess?.();
      }
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        void uploadFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed px-6 py-10 text-center transition-colors ${
        isDragging ? "border-brand/60 bg-brand/8" : "border-brand/25 hover:border-brand/45 hover:bg-brand/5"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => void uploadFiles(e.target.files)}
      />
      {isUploading ? (
        <Loader2 size={26} className="animate-spin text-brand-2" />
      ) : (
        <UploadCloud size={26} className="text-brand-2" />
      )}
      <p className="text-[0.85rem] font-medium text-text">
        {isUploading ? "Uploading…" : "Drop files here or click to upload"}
      </p>
      <p className="text-[0.72rem] text-text/40">Files are private until you share them</p>
    </div>
  );
}
