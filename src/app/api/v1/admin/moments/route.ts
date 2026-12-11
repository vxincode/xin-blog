import { type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/session";
import { handle, ok, paginated, parsePagination, toPagination } from "@/server/lib/response";
import { createMoment, listMoments } from "@/server/services/moments";
import { parseOptionalDate, momentSchema } from "@/server/validators";

export async function GET(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const { page, pageSize } = parsePagination(request.nextUrl.searchParams, 20, 100);
    const { items, total } = await listMoments({ page, pageSize });
    return paginated(items, toPagination(page, pageSize, total));
  });
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    await requireAdmin(request);
    const input = momentSchema.parse(await request.json());
    const createdAt = parseOptionalDate(input.createdAt);
    return ok(await createMoment({ ...input, createdAt: createdAt ?? undefined }), 201);
  });
}
