import "dotenv/config";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "../src/server/db";

async function main() {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("数据库迁移完成");
  await pool.end();
}

main().catch((error) => {
  console.error("数据库迁移失败：", error);
  process.exit(1);
});
