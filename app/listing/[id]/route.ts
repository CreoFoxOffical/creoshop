import { productClip, listingPhoto } from "../../orders";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  if (query.has("clip") && /^\d+$/.test(id)) {
    const preview = query.get("clip")==="preview";
    const bytes = await productClip(Number(id), preview).catch(()=>null);
    if (!bytes) return new Response(null,{status:404});
    const headers = new Headers({
      "Cache-Control":"private, no-store",
      "Content-Type":"video/mp4",
      "X-Content-Type-Options":"nosniff",
      "Content-Security-Policy":"default-src 'none'; media-src 'self'; sandbox",
      "Accept-Ranges":"bytes",
    });
    const range = request.headers.get("range");
    if (!range) return new Response(bytes,{headers});
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const last = bytes.length-1;
    const from = match?.[1] ? Number(match[1]) : Math.max(0,bytes.length-Number(match?.[2]));
    const to = match?.[1] && match[2] ? Math.min(last,Number(match[2])) : last;
    if (!match || !Number.isSafeInteger(from) || from>to || from>last)
      return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+bytes.length}});
    headers.set("Content-Range","bytes "+from+"-"+to+"/"+bytes.length);
    headers.set("Content-Length",String(to-from+1));
    return new Response(bytes.slice(from,to+1),{status:206,headers});
  }
  const photo = /^[0-9]+$/.test(id) ? await listingPhoto(Number(id), new URL(request.url).searchParams.get("alternate")==="1") : null;
  if (!photo) return new Response(null, { status: 404 });
  return new Response(photo, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
