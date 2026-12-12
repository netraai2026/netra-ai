import fs from "fs";
import os from "os";
import path from "path";
import { createInitialSeedDatabase } from "@/lib/server/seed";
import { createSupabaseAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/server";
import { NetraDatabase } from "@/lib/types";

const SUPABASE_STATE_KEY = "netra_os_state_v3";

function resolveDataDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "netra-data");
  }
  return path.join(process.cwd(), ".netra-data");
}

const globalForNetra = globalThis as unknown as {
  __netraDbCache?: NetraDatabase;
  __netraLastHydrateMs?: number;
  __netraSupabaseStatus?: string;
};

export function getStorageHealth(): string {
  return globalForNetra.__netraSupabaseStatus || "uninitialized";
}

let writeQueue: Promise<unknown> = Promise.resolve();

function ensureLoadedSync(): NetraDatabase {
  const dataDir = resolveDataDir();
  const dbPath = path.join(dataDir, "store.json");

  if (globalForNetra.__netraDbCache) {
    return globalForNetra.__netraDbCache;
  }

  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(dbPath)) {
      const initial = createInitialSeedDatabase();
      fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2), "utf8");
      globalForNetra.__netraDbCache = initial;
      return initial;
    }
    const raw = fs.readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(raw) as NetraDatabase;
    globalForNetra.__netraDbCache = parsed;
    return parsed;
  } catch {
    const initial = createInitialSeedDatabase();
    globalForNetra.__netraDbCache = initial;
    return initial;
  }
}

export async function hydrateDb(force = false): Promise<NetraDatabase> {
  const now = Date.now();
  if (
    !force &&
    !isSupabaseAdminConfigured() &&
    globalForNetra.__netraDbCache &&
    globalForNetra.__netraLastHydrateMs &&
    now - globalForNetra.__netraLastHydrateMs < 3000
  ) {
    return globalForNetra.__netraDbCache;
  }

  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("portal_settings")
          .select("value")
          .eq("key", SUPABASE_STATE_KEY)
          .maybeSingle();

        if (!error && data?.value) {
          const remoteDb = data.value as NetraDatabase;
          globalForNetra.__netraDbCache = remoteDb;
          globalForNetra.__netraLastHydrateMs = now;
          globalForNetra.__netraSupabaseStatus = "connected";
          return remoteDb;
        }
        if (!error && !data) {
          // Initialize remote state once if table exists and row is missing
          const local = ensureLoadedSync();
          const { error: upErr } = await supabase.from("portal_settings").upsert(
            { key: SUPABASE_STATE_KEY, value: local },
            { onConflict: "key" }
          );
          globalForNetra.__netraLastHydrateMs = now;
          globalForNetra.__netraSupabaseStatus = upErr ? `upsert_error:${upErr.message}` : "connected";
          return local;
        }
        if (error) {
          globalForNetra.__netraSupabaseStatus = `query_error:${error.message}`;
        }
      }
    } catch (e) {
      globalForNetra.__netraSupabaseStatus = `exception:${e instanceof Error ? e.message : "unknown"}`;
    }
  } else {
    globalForNetra.__netraSupabaseStatus = "admin_key_missing";
  }

  const local = ensureLoadedSync();
  globalForNetra.__netraLastHydrateMs = now;
  return local;
}

async function persistToSupabase(db: NetraDatabase): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    if (!supabase) return;
    // Strip any null bytes (\u0000) that PostgreSQL jsonb rejects
    const sanitized = JSON.parse(
      JSON.stringify(db).replace(/\\u0000/g, "")
    ) as NetraDatabase;
    const { error } = await supabase.from("portal_settings").upsert(
      {
        key: SUPABASE_STATE_KEY,
        value: sanitized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    globalForNetra.__netraLastHydrateMs = Date.now();
    globalForNetra.__netraSupabaseStatus = error
      ? `upsert_error:${error.message}`
      : "connected";
  } catch (e) {
    globalForNetra.__netraSupabaseStatus = `persist_exception:${
      e instanceof Error ? e.message : "unknown"
    }`;
  }
}

export function readDb(): NetraDatabase {
  return ensureLoadedSync();
}

export async function mutateDb<T>(
  mutator: (db: NetraDatabase) => T | Promise<T>
): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await hydrateDb(true);
    const result = await mutator(db);
    globalForNetra.__netraDbCache = db;
    try {
      const dataDir = resolveDataDir();
      const dbPath = path.join(dataDir, "store.json");
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const tmpPath = `${dbPath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
      fs.renameSync(tmpPath, dbPath);
    } catch {
      // Keep in-memory cache if filesystem is strictly read-only
    }
    await persistToSupabase(db);
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function resetDbForTests(customDb?: NetraDatabase): NetraDatabase {
  const db = customDb ?? createInitialSeedDatabase();
  globalForNetra.__netraDbCache = db;
  globalForNetra.__netraLastHydrateMs = Date.now();
  const dataDir = resolveDataDir();
  const dbPath = path.join(dataDir, "store.json");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf8");
  return db;
}
