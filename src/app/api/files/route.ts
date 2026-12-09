import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 500 });
    }

    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let files: Array<Record<string, unknown>> | null = null;

    const uploadedAtQuery = await supabase
      .from("portal_files")
      .select("*")
      .eq("owner_id", user.id)
      .order("uploaded_at", { ascending: false });

    if (uploadedAtQuery.error) {
      const createdAtQuery = await supabase
        .from("portal_files")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false });

      if (createdAtQuery.error) {
        return NextResponse.json({ error: createdAtQuery.error.message }, { status: 500 });
      }

      files = createdAtQuery.data;
    } else {
      files = uploadedAtQuery.data;
    }

    const normalizedFiles = (files ?? []).map((file) => ({
      ...file,
      size_bytes: file.size_bytes ?? file.size ?? null,
    }));

    return NextResponse.json({ files: normalizedFiles });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const bucketName = "company-files";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const storagePath = `${user.id}/${crypto.randomUUID()}-${file.name}`;

  const { data: storageData, error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(storagePath, file, { contentType: file.type || undefined });

  if (uploadError || !storageData?.path) {
    return NextResponse.json(
      { error: uploadError?.message ?? "Upload failed without a storage path." },
      { status: 500 },
    );
  }

  const { error: insertError } = await supabase.from("portal_files").insert({
    owner_id: user.id,
    file_name: file.name,
    storage_path: storageData.path,
    size: file.size,
    size_bytes: file.size,
    mime_type: file.type || null,
  });

  if (insertError) {
    await supabase.storage.from(bucketName).remove([storageData.path]);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
