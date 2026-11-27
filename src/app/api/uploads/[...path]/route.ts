import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { DATA_DIR } from "@/lib/store";

// Yerel (Supabase'siz) modda yüklenen logoları sunar.
const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
};

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  const root = path.join(DATA_DIR, "uploads");
  const file = path.resolve(root, ...parts);

  // Klasör dışına çıkmayı engelle (../)
  if (!file.startsWith(root + path.sep)) return new NextResponse("Not found", { status: 404 });

  const ext = path.extname(file).slice(1).toLowerCase();
  const type = TYPES[ext];
  if (!type || !fs.existsSync(file)) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(new Uint8Array(fs.readFileSync(file)), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // SVG içindeki olası script çalışmasın
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
