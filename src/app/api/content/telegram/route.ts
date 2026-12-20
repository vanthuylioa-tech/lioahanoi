import { z } from "zod";
import { checkContentKey, inboxForApi } from "@/server/content-api";
import { fail, ok } from "@/server/http";
import { db } from "@/server/repositories";

/** GET /api/content/telegram?status=moi — máy kỹ thuật viên đăng trong nhóm "viết bài" */
export async function GET(request: Request) {
  const denied = checkContentKey(request);
  if (denied) return denied;
  const param = new URL(request.url).searchParams.get("status") ?? "moi";
  const status = z.enum(["moi", "da-viet", "bo", "tat-ca"]).safeParse(param);
  if (!status.success) return fail(422, "status là moi, da-viet, bo hoặc tat-ca");
  const posts = await db.inbox.list(status.data === "tat-ca" ? undefined : status.data, 100);
  return ok(posts.map(inboxForApi));
}
