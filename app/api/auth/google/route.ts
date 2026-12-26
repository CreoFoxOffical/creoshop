import { googleComplete } from "../../../orders";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const callback = new URL(request.url);
  let ok = false;
  try {
    ok = await googleComplete(
      callback.searchParams.get("state") ?? "",
      callback.searchParams.get("code") ?? "",
    );
  } catch {
    ok = false;
  }
  const target = new URL("/", process.env.GOOGLE_CALLBACK_URL || callback.origin);
  if (!ok) target.searchParams.set("login", "failed");
  return new Response(null, {
    status: 303,
    headers: {
      Location: target.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
