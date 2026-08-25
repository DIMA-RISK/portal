-- 1. Create files table
CREATE TABLE IF NOT EXISTS public.files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  size_bytes BIGINT,
  mime_type TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create file shares table
CREATE TABLE IF NOT EXISTS public.file_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id UUID NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
  shared_with_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL DEFAULT 'view' CHECK (permission IN ('view', 'download')),
  shared_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(file_id, shared_with_user_id)
);

-- Enable RLS
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.file_shares ENABLE ROW LEVEL SECURITY;

-- Policies for files
CREATE POLICY "Users can manage their own files" ON public.files
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can view files shared with them" ON public.files
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.file_shares
      WHERE file_shares.file_id = files.id
      AND file_shares.shared_with_user_id = auth.uid()
    )
  );

-- Policies for file_shares
CREATE POLICY "File owners can manage shares" ON public.file_shares
  FOR ALL TO authenticated
  USING (shared_by_user_id = auth.uid())
  WITH CHECK (shared_by_user_id = auth.uid());

CREATE POLICY "Users can view their shared access" ON public.file_shares
  FOR SELECT TO authenticated
  USING (shared_with_user_id = auth.uid());
