import pg from "pg";

/**
 * Test helpers for the row-level security tests. They connect to the LOCAL Supabase
 * database (`npm run db:start`) and run each query as a given Data API role, exactly as
 * PostgREST does: `set local role` plus the caller's JWT claims.
 */

export const DB_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

// Fixed ids from supabase/seed.sql.
export const ids = {
  org: "00000000-0000-4000-8000-000000000001",
  admin: "00000000-0000-4000-8000-0000000000a1",
  owner1User: "00000000-0000-4000-8000-0000000000b1",
  owner2User: "00000000-0000-4000-8000-0000000000b2",
  owner1: "00000000-0000-4000-8000-0000000000c1",
  owner2: "00000000-0000-4000-8000-0000000000c2",
  owner3: "00000000-0000-4000-8000-0000000000c3",
  /** Owned by owner 1 only. */
  acaciaBay: "00000000-0000-4000-8000-000000000101",
  /** Owned by owner 1 and owner 3. */
  kinloch: "00000000-0000-4000-8000-000000000102",
  /** Owned by owner 2 only, not shown on the website. */
  nukuhau: "00000000-0000-4000-8000-000000000103",
  /** Owned by owner 2 only, shown on the website. */
  onetangi: "00000000-0000-4000-8000-000000000104",
  /** Owned by owner 1 only, not shown on the website. */
  ponsonby: "00000000-0000-4000-8000-000000000106",
} as const;

export type Actor =
  | { kind: "anon" }
  | { kind: "user"; userId: string };

export const anon: Actor = { kind: "anon" };
export const asUser = (userId: string): Actor => ({ kind: "user", userId });

let pool: pg.Pool | undefined;
function getPool() {
  pool ??= new pg.Pool({ connectionString: DB_URL, max: 4 });
  return pool;
}

export async function closePool() {
  await pool?.end();
  pool = undefined;
}

/**
 * Runs `fn` inside a transaction as the given actor, then always rolls back, so tests
 * never change the seeded data.
 */
export async function as<T>(
  actor: Actor,
  fn: (client: pg.PoolClient) => Promise<T>,
  /** SQL run first, as the database owner, in the same transaction (test fixtures). */
  setup?: string,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    if (setup) await client.query(setup);
    const role = actor.kind === "anon" ? "anon" : "authenticated";
    const claims =
      actor.kind === "anon"
        ? { role: "anon" }
        : { role: "authenticated", sub: actor.userId, aud: "authenticated" };
    await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    await client.query(`set local role ${role}`);
    return await fn(client);
  } finally {
    await client.query("rollback").catch(() => {});
    client.release();
  }
}

/** Runs a query as the actor and returns its rows. */
export async function rows<T = Record<string, unknown>>(
  actor: Actor,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return as(actor, async (c) => (await c.query(sql, params)).rows as T[]);
}

/** Runs a statement as the actor and returns the number of rows it affected. */
export async function affected(actor: Actor, sql: string, params: unknown[] = []): Promise<number> {
  return as(actor, async (c) => (await c.query(sql, params)).rowCount ?? 0);
}

/** Runs a statement as the actor and returns the Postgres error code it fails with, or null. */
export async function errorCode(actor: Actor, sql: string, params: unknown[] = []): Promise<string | null> {
  return as(actor, async (c) => {
    try {
      await c.query(sql, params);
      return null;
    } catch (error) {
      return (error as { code?: string }).code ?? "unknown";
    }
  });
}

/** Reads as the database owner (no RLS), for checking settings such as storage buckets. */
export async function ownerRows<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await getPool().query(sql, params)).rows as T[];
}
