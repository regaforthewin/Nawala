import { readdir, readFile } from "node:fs/promises";

const MIGRATIONS_DIR = new URL("./migrations/", import.meta.url);

/** Applies each unapplied migration in filename order, and returns their names. */
export async function migrate(db) {
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();

  // One transaction: either every pending migration applies or none does.
  return db.transaction(async (tx) => {
    // Serialises concurrent deploys. The number only has to be unique to this app.
    await tx.query("SELECT pg_advisory_xact_lock(7204511)");
    await tx.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const { rows } = await tx.query("SELECT name FROM schema_migrations");
    const done = new Set(rows.map((row) => row.name));
    const pending = files.filter((file) => !done.has(file));

    for (const file of pending) {
      await tx.exec(await readFile(new URL(file, MIGRATIONS_DIR), "utf8"));
      await tx.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    }
    return pending;
  });
}
