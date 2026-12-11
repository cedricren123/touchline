import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { clientIp, sha256 } from "@/lib/races";

const MAX_BYTES = 300 * 1024;
const PER_IP_PER_HOUR = 30;

// Identify the real format from the file's first bytes (never trust the declared type). SVG is rejected.
function sniff(b: Uint8Array): { ext: string; type: string } | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", type: "image/png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP")
    return { ext: "webp", type: "image/webp" };
  return null;
}

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Logo must be 300 KB or less" }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return NextResponse.json({ error: "PNG, JPG or WebP only" }, { status: 400 });

  const db = supabaseAdmin();
  const folder = sha256("pitwall-logo:" + clientIp(req)).slice(0, 16);
  const { data: existing } = await db.storage.from("sponsor-logos").list(folder, { limit: 100 });
  const recent = (existing ?? []).filter((f) => f.created_at && Date.now() - Date.parse(f.created_at) < 3600_000);
  if (recent.length >= PER_IP_PER_HOUR) return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });

  const path = `${folder}/${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await db.storage.from("sponsor-logos").upload(path, bytes, { contentType: kind.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = db.storage.from("sponsor-logos").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
