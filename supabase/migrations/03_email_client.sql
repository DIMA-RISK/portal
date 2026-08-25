CREATE TABLE IF NOT EXISTS public.portal_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  size_bytes BIGINT,
  mime_type TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.portal_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own portal files" ON public.portal_files
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can view portal files shared with them" ON public.portal_files
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.file_shares fs
      WHERE fs.file_id = portal_files.id
      AND fs.shared_with_user_id = auth.uid()
    )
  );

INSERT INTO storage.buckets (id, name, public)
VALUES ('company-files', 'company-files', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can manage company files they own" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'company-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'company-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Authenticated users can read shared company files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'company-files' AND EXISTS (
      SELECT 1
      FROM public.portal_files pf
      JOIN public.file_shares fs ON fs.file_id = pf.id
      WHERE pf.storage_path = storage.objects.name
      AND fs.shared_with_user_id = auth.uid()
      AND fs.permission = 'download'
    )
  );

CREATE TABLE IF NOT EXISTS public.emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  folder TEXT NOT NULL DEFAULT 'inbox' CHECK (folder IN ('inbox', 'sent', 'drafts', 'trash')),
  thread_id TEXT,
  imap_uid BIGINT,
  message_id TEXT,
  sender_name TEXT,
  sender_email TEXT,
  recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
  cc JSONB NOT NULL DEFAULT '[]'::jsonb,
  bcc JSONB NOT NULL DEFAULT '[]'::jsonb,
  subject TEXT,
  preview TEXT,
  body_html TEXT,
  body_text TEXT,
  seen BOOLEAN NOT NULL DEFAULT false,
  sent_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw_headers JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (user_id, imap_uid, folder)
);

CREATE INDEX IF NOT EXISTS idx_emails_user_folder
  ON public.emails (user_id, folder, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_emails_user_search
  ON public.emails (user_id, subject, sender_email, sent_at);

ALTER TABLE public.emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own emails" ON public.emails
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own emails" ON public.emails
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own emails" ON public.emails
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.email_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id UUID NOT NULL REFERENCES public.emails(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.email_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own email attachments" ON public.email_attachments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.emails e
      WHERE e.id = email_attachments.email_id
      AND e.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert attachments for their own emails" ON public.email_attachments
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.emails e
      WHERE e.id = email_attachments.email_id
      AND e.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own email attachments" ON public.email_attachments
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.emails e
      WHERE e.id = email_attachments.email_id
      AND e.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can manage their own storage for attachments" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'company-files' AND (
      (storage.foldername(name))[1] = auth.uid()::text OR
      EXISTS (
        SELECT 1
        FROM public.emails e
        WHERE e.user_id = auth.uid()
          AND e.id::text = (storage.foldername(name))[2]
      )
    )
  )
  WITH CHECK (
    bucket_id = 'company-files' AND (storage.foldername(name))[1] = auth.uid()::text
  );
