import fs from "fs";
import os from "os";
import path from "path";
import { createInitialSeedDatabase } from "@/lib/server/seed";
import { NetraDatabase } from "@/lib/types";

function resolveDataDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "netra-data");
  }
  return path.join(process.cwd(), ".netra-data");
}

const globalForNetra = globalThis as unknown as {
  __netraDbCache?: NetraDatabase;
};

let writeQueue: Promise<unknown> = Promise.resolve();

function ensureLoadedSync(): NetraDatabase {
  const dataDir = resolveDataDir();
  const dbPath = path.join(dataDir, "store.json");

  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(dbPath)) {
      const initial = globalForNetra.__netraDbCache ?? createInitialSeedDatabase();
      fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2), "utf8");
      globalForNetra.__netraDbCache = initial;
      return initial;
    }
    const raw = fs.readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(raw) as NetraDatabase;
    globalForNetra.__netraDbCache = parsed;
    return parsed;
  } catch {
    if (!globalForNetra.__netraDbCache) {
      globalForNetra.__netraDbCache = createInitialSeedDatabase();
    }
    return globalForNetra.__netraDbCache;
  }
}

export function readDb(): NetraDatabase {
  return ensureLoadedSync();
}

export async function mutateDb<T>(
  mutator: (db: NetraDatabase) => T | Promise<T>
): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = ensureLoadedSync();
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
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function resetDbForTests(customDb?: NetraDatabase): NetraDatabase {
  const db = customDb ?? createInitialSeedDatabase();
  globalForNetra.__netraDbCache = db;
  const dataDir = resolveDataDir();
  const dbPath = path.join(dataDir, "store.json");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf8");
  return db;
}
