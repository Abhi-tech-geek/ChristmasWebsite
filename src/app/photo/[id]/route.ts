import { downloadPhoto, getPhotoFile } from "@/lib/server/data";
import { verifyPhotoSignature } from "@/lib/server/photoUrl";

/** Streams a gift photo from the private bucket. Requires a signed URL from a page that may show it. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  if (!verifyPhotoSignature(id, url.searchParams.get("e"), url.searchParams.get("s"))) {
    return new Response("Not found", { status: 404 });
  }

  const file = await getPhotoFile(id);
  const bytes = file ? await downloadPhoto(file.path) : null;
  if (!file || !bytes) return new Response("Not found", { status: 404 });

  return new Response(bytes, {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": "inline",
      // The URL carries its own expiry, so the browser may keep it until then.
      "Cache-Control": "private, max-age=3600",
    },
  });
}
