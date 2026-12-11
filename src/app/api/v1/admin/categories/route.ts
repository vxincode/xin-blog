import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok } from "@/server/lib/response";
import { createCategory, listCategories } from "@/server/services/categories";
import { categorySchema } from "@/server/validators";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    return ok(await listCategories());
  });
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = categorySchema.parse(await request.json());
    return ok(await createCategory(input), 201);
  });
}
