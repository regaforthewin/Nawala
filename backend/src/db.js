/**
 * Opens the database named by `url`. Every driver is reduced to:
 *   query(text, params) -> { rows }
 *   exec(sql)           -> runs a multi-statement script
 *   transaction(fn)     -> fn receives { query, exec }
 *   close()
 *
 * `pglite:<directory>` and `pglite:memory` run PostgreSQL in-process for local
 * development and tests. Only one process can open a directory at a time.
 */
export async function openDatabase(url) {
  if (url.startsWith("pglite:")) {
    return openPglite(url.slice("pglite:".length));
  }
  return openPostgres(url);
}

async function openPostgres(connectionString) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (err) => console.error("Idle database client error:", err.message));

  const wrap = (client) => ({
    query: (text, params) => client.query(text, params),
    exec: (sql) => client.query(sql),
  });

  return {
    ...wrap(pool),
    async transaction(fn) {
      const client = await pool.connect();
      let broken;
      try {
        await client.query("BEGIN");
        const result = await fn(wrap(client));
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch((rollbackErr) => {
          broken = rollbackErr;
        });
        throw err;
      } finally {
        client.release(broken);
      }
    },
    close: () => pool.end(),
  };
}

async function openPglite(location) {
  const { PGlite } = await import("@electric-sql/pglite");
  const inMemory = location === "memory";
  if (!inMemory) {
    const { mkdir } = await import("node:fs/promises");
    await mkdir(location, { recursive: true });
  }
  const client = await PGlite.create(inMemory ? undefined : location);

  return {
    query: (text, params) => client.query(text, params),
    exec: (sql) => client.exec(sql),
    transaction: (fn) => client.transaction(fn),
    close: () => client.close(),
  };
}

const UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "53300", // too_many_connections
  "57P01", // admin_shutdown
  "57P03", // cannot_connect_now
]);

/** True when an error means the database cannot be reached, not that a query is wrong. */
export function isDatabaseUnavailable(err) {
  return (
    UNAVAILABLE_CODES.has(err?.code) ||
    /^08/.test(err?.code ?? "") ||
    /connection timeout|Connection terminated/i.test(err?.message ?? "")
  );
}
