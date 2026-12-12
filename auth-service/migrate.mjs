import { getMigrations } from "better-auth/db/migration";
import { auth, config, pool } from "./auth.mjs";

try {
  const database = new URL(config.databaseURL);
  if (database.pathname === "/linkpulse_test") {
    throw new Error("Never run auth migrations against the guarded FastAPI test database.");
  }
  const migration = await getMigrations(auth.options);
  console.log((await migration.compileMigrations()) || "Auth schema is up to date.");
  if (process.argv.includes("--apply")) {
    await migration.runMigrations();
    console.log("Better Auth migration applied.");
  } else {
    console.log(
      "Review-only mode. Re-run with --apply only after reviewing the SQL and target database.",
    );
  }
} finally {
  await pool.end();
}
