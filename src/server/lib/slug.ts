/**
 * 生成 URL 友好的 slug。
 * 纯中文标题会保留中文字符（可用），后台也可以手动填写英文 slug。
 */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** 在给定集合里确保 slug 唯一：冲突时追加 -2、-3 … */
export function uniqueSlug(base: string, taken: Set<string>): string {
  const root = slugify(base) || `item-${Date.now().toString(36)}`;
  if (!taken.has(root)) {
    taken.add(root);
    return root;
  }
  let index = 2;
  while (taken.has(`${root}-${index}`)) index += 1;
  const result = `${root}-${index}`;
  taken.add(result);
  return result;
}
