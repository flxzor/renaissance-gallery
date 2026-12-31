import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import dotenv from 'dotenv';

/** Cari file ke atas dari folder modul ini (src/prisma atau dist/prisma). */
function findUp(file: string): string | null {
  let dir = import.meta.dirname;
  for (let i = 0; i < 8; i += 1) {
    const candidate = join(dir, file);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

// Muat backend/.env dulu (JWT, Groq), lalu .env.local di root project
// yang ditulis oleh `neon deploy`. Nilai Neon menang atas nilai lokal.
const backendEnv = findUp('.env');
if (backendEnv) dotenv.config({ path: backendEnv, quiet: true });

const rootEnvLocal = findUp('.env.local');
if (rootEnvLocal) dotenv.config({ path: rootEnvLocal, override: true, quiet: true });
