import fs from "fs";
import path from "path";
import { createInitialSeedDatabase } from "@/lib/server/seed";
import { NetraDatabase } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), ".netra-data");
const DB_PATH = path.join(DATA_DIR, "store.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function ensureLoadedSync(): NetraDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, "utf8");
  return JSON.parse(raw) as NetraDatabase;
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
    const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmpPath, DB_PATH);
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function resetDbForTests(customDb?: NetraDatabase): NetraDatabase {
  const db = customDb ?? createInitialSeedDatabase();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  return db;
}
