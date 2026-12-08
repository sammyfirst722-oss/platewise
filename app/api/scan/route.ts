import { maxPhotoBytes, resolveScanProvider, scanPhoto, ScanError } from "@/lib/scan";

export const runtime = "nodejs";
export const maxDuration = 60;
let activeLocalScan = false;

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!sameOrigin(request)) return reply({ code: "origin" }, 403);
  const type = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (!type || !["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/heic", "image/heif", "application/octet-stream"].includes(type)) {
    return reply({ code: "format" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxPhotoBytes) return reply({ code: "size" }, 413);
  if (!request.body) return reply({ code: "format" }, 415);
  const singleFlight = resolveScanProvider() === "ollama";
  if (singleFlight && activeLocalScan) return reply({ code: "busy" }, 429);

  if (singleFlight) activeLocalScan = true;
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
    if (singleFlight) activeLocalScan = false;
  }
}
