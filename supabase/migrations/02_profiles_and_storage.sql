-- Profiles table: mirrors auth.users so the app can look up a collaborator by
-- email when sharing a file (clients cannot query auth.users directly).
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'Employee',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (true);

-- Keep profiles in sync with auth.users on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    COALESCE(NEW.raw_user_meta_data->>'role', 'Employee')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill profiles for any users created before this migration ran
INSERT INTO public.profiles (id, email, full_name, role)
SELECT id,
       email,
       raw_user_meta_data->>'full_name',
       COALESCE(raw_user_meta_data->>'role', 'Employee')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Private storage bucket for uploaded file bytes. Object paths are always
-- prefixed with the owner's user id, e.g. `${owner_id}/${file_id}-${filename}`.
INSERT INTO storage.buckets (id, name, public)
VALUES ('files', 'files', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Owners can manage their own storage objects" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'files' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users with download access can read shared storage objects" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'files' AND EXISTS (
      SELECT 1 FROM public.files f
      JOIN public.file_shares fs ON fs.file_id = f.id
      WHERE f.storage_path = storage.objects.name
      AND fs.shared_with_user_id = auth.uid()
      AND fs.permission = 'download'
    )
  );
