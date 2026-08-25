"use client";

import { useCallback, useEffect, useState } from "react";
import FilesTable from "./FilesTable";
import UploadZone from "./UploadZone";
import type { FileRow, ShareRow } from "../types";

type FilesApiResponse = {
  files?: FileRow[];
  error?: string;
};

export default function FilesTableContainer({
  initialFiles,
  sharesByFile,
  ownerEmailByFile,
  downloadPermissionByFile,
  currentUserId,
}: {
  initialFiles: FileRow[];
  sharesByFile: Record<string, ShareRow[]>;
  ownerEmailByFile: Record<string, string>;
  downloadPermissionByFile: Record<string, "view" | "download">;
  currentUserId: string;
}) {
  const [files, setFiles] = useState<FileRow[]>(initialFiles);

  const fetchFiles = useCallback(async () => {
    const res = await fetch("/api/files", { cache: "no-store" });
    const data = (await res.json()) as FilesApiResponse | FileRow[];

    if (Array.isArray(data)) {
      console.log("Fetched files:", data, null);
      setFiles(data);
      return;
    }

    console.log("Fetched files:", data.files, data.error ?? null);
    if (res.ok) {
      setFiles(data.files ?? []);
    }
  }, []);

  useEffect(() => {
    void fetchFiles();
  }, [fetchFiles]);

  return (
    <>
      <UploadZone onUploadSuccess={fetchFiles} />
      <FilesTable
        files={files}
        sharesByFile={sharesByFile}
        ownerEmailByFile={ownerEmailByFile}
        downloadPermissionByFile={downloadPermissionByFile}
        currentUserId={currentUserId}
        onDeleteSuccess={fetchFiles}
      />
    </>
  );
}
