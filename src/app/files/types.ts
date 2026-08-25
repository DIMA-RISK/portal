export type FileRow = {
  id: string;
  owner_id: string;
  file_name: string;
  storage_path: string;
  size_bytes: number | null;
  mime_type: string | null;
  uploaded_at: string | null;
  created_at?: string | null;
};

export type ShareRow = {
  id: string;
  file_id: string;
  permission: "view" | "download";
  shared_at: string;
  shared_with_user_id: string;
  shared_with_email: string;
};
