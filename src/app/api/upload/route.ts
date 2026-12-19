import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { AdminAuthError, requireProfileAccess } from "@/lib/auth-server";

const BUCKET = "shop-media";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type UploadKind = "avatar" | "cover" | "background";

function matchesImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === "image/gif") {
    return (
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x38 &&
      (bytes[4] === 0x37 || bytes[4] === 0x39) &&
      bytes[5] === 0x61
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

function extractBucketObjectPath(publicUrl: string): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split("?")[0];
  try {
    const decoded = decodeURIComponent(rawPath);
    if (decoded.includes("..") || decoded.includes("\\")) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const file = formData.get("file");
    const kind = formData.get("kind") as UploadKind | null;
    const profileId = String(formData.get("profileId") ?? "");

    if (!UUID_REGEX.test(profileId)) {
      return NextResponse.json(
        { error: "Invalid profile identifier." },
        { status: 400 }
      );
    }

    const { supabase } = await requireProfileAccess(profileId);

    if (kind !== "avatar" && kind !== "cover" && kind !== "background") {
      return NextResponse.json(
        { error: "Invalid upload kind." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        {
          error:
            "Unsupported image type. Allowed formats: JPG, PNG, WebP, and GIF.",
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image file size must be 5 MB or smaller." },
        { status: 400 }
      );
    }

    // Look up current URL to clean up previous storage object on replacement
    let previousUrl = "";
    if (kind === "avatar" || kind === "cover") {
      const { data: prof } = await supabase
        .from("profiles")
        .select("profile_image, cover_image")
        .eq("id", profileId)
        .maybeSingle();
      previousUrl =
        kind === "avatar" ? prof?.profile_image ?? "" : prof?.cover_image ?? "";
    } else {
      const { data: app } = await supabase
        .from("appearance")
        .select("background_image")
        .eq("profile_id", profileId)
        .maybeSingle();
      previousUrl = app?.background_image ?? "";
    }

    const filePath = `profiles/${profileId}/${kind}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const headerBytes = new Uint8Array(arrayBuffer.slice(0, 16));
    if (!matchesImageMagicBytes(headerBytes, file.type)) {
      return NextResponse.json(
        {
          error:
            "File content does not match a valid JPG, PNG, WebP, or GIF image.",
        },
        { status: 400 }
      );
    }

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, arrayBuffer, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET).getPublicUrl(filePath);

    // Persist new URL in database
    if (kind === "avatar") {
      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ profile_image: publicUrl })
        .eq("id", profileId);
      if (dbErr) {
        await supabase.storage.from(BUCKET).remove([filePath]);
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }
    } else if (kind === "cover") {
      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ cover_image: publicUrl, show_cover_image: true })
        .eq("id", profileId);
      if (dbErr) {
        await supabase.storage.from(BUCKET).remove([filePath]);
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }
    } else {
      const { error: dbErr } = await supabase
        .from("appearance")
        .update({
          background_type: "image",
          background_image: publicUrl,
        })
        .eq("profile_id", profileId);
      if (dbErr) {
        await supabase.storage.from(BUCKET).remove([filePath]);
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }
    }

    // Best-effort cleanup of replaced file in shop-media bucket (scoped to this shop's prefix)
    const oldPath = extractBucketObjectPath(previousUrl);
    if (
      oldPath &&
      oldPath !== filePath &&
      oldPath.startsWith(`profiles/${profileId}/`)
    ) {
      await supabase.storage.from(BUCKET).remove([oldPath]);
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ url: publicUrl, path: filePath });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { error: err.message, unauthorized: true },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      profileId?: string;
      kind?: UploadKind;
      currentUrl?: string;
    };

    const profileId = String(body.profileId ?? "");
    const kind = body.kind;
    const currentUrl = String(body.currentUrl ?? "");

    if (!UUID_REGEX.test(profileId)) {
      return NextResponse.json(
        { error: "Invalid profile identifier." },
        { status: 400 }
      );
    }

    const { supabase } = await requireProfileAccess(profileId);

    if (kind !== "avatar" && kind !== "cover" && kind !== "background") {
      return NextResponse.json(
        { error: "Invalid image kind." },
        { status: 400 }
      );
    }

    const storagePath = extractBucketObjectPath(currentUrl);
    if (storagePath) {
      if (!storagePath.startsWith(`profiles/${profileId}/`)) {
        return NextResponse.json(
          { error: "Forbidden: Image path does not belong to this shop." },
          { status: 403 }
        );
      }
      const { error: removeErr } = await supabase.storage
        .from(BUCKET)
        .remove([storagePath]);
      if (removeErr) {
        return NextResponse.json(
          { error: `Failed to delete image: ${removeErr.message}` },
          { status: 500 }
        );
      }
    }

    if (kind === "avatar") {
      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ profile_image: "" })
        .eq("id", profileId);
      if (dbErr) {
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }
    } else if (kind === "cover") {
      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ cover_image: "" })
        .eq("id", profileId);
      if (dbErr) {
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }
    } else {
      const { error: dbErr } = await supabase
        .from("appearance")
        .update({ background_image: "" })
        .eq("profile_id", profileId);
      if (dbErr) {
        return NextResponse.json({ error: dbErr.message }, { status: 500 });
      }
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json(
        { error: err.message, unauthorized: true },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 500 }
    );
  }
}
