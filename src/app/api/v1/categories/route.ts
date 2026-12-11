import { handle, ok } from "@/server/lib/response";
import { listCategories } from "@/server/services/categories";

/** 分类列表（含已发布文章数） */
export async function GET() {
  return handle(async () => ok(await listCategories({ publishedOnly: true })));
}
