import { maxPhotoBytes, scanPhoto, ScanError } from "@/lib/scan";

export const runtime = "nodejs";
let active = false;

export async function POST(request: Request) {
  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  const origin = request.headers.get("origin");
  const address = new URL(request.url);
  const host = request.headers.get("host") ?? address.host;
  if ((origin && origin !== address.protocol + "//" + host) || request.headers.get("sec-fetch-site") === "cross-site") {
    return reply({ code: "origin" }, 403);
  }
  const type = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (!type || !["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/heic", "image/heif", "application/octet-stream"].includes(type)) {
    return reply({ code: "format" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxPhotoBytes) return reply({ code: "size" }, 413);
  if (!request.body) return reply({ code: "format" }, 415);
  if (active) return reply({ code: "busy" }, 429);

  active = true;
  try {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxPhotoBytes) {
        void reader.cancel().catch(() => {});
        return reply({ code: "size" }, 413);
      }
      chunks.push(value);
    }
    const result = await scanPhoto(Buffer.concat(chunks), request.signal);
    return reply(result);
  } catch (error) {
    if (error instanceof ScanError) return reply({ code: error.code }, error.status);
    if (request.signal.aborted) return reply({ code: "canceled" }, 499);
    if (error instanceof Error && error.name === "TimeoutError") return reply({ code: "timeout" }, 504);
    return reply({ code: "unavailable" }, 503);
  } finally {
    active = false;
  }
}
