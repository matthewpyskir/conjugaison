import { isSignedIn } from "@/lib/auth";
import { exportAll } from "@/lib/data/backup";
import { rawDb } from "@/lib/db";

export async function GET() {
  if (!(await isSignedIn())) return new Response("Sign in first.", { status: 401 });
  const data = await exportAll(await rawDb());
  return new Response(JSON.stringify(data, null, 1), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="atelier-${data.exportedAt.slice(0, 10)}.json"`, "Cache-Control": "no-store" },
  });
}
