// Códigos de invitación de un solo uso sin base de datos (env INVITE_CODES o archivo JSON local).
// Se desactiva en dev local con DISABLE_INVITE_CODES=1 (o REQUIRE_INVITE_CODE=0).
import type http from 'node:http';
import {createHash, timingSafeEqual} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_CODES_FILE = path.join(ROOT, 'server', 'invite-codes.json');
const DEFAULT_TEXT_FILE = path.join(ROOT, 'INVITE_CODES.txt');

export type InviteEntry = {
  code: string;
  used: boolean;
  used_at: string | null;
  job_id: string | null;
};

type InviteValidationOk = {ok: true; code: string};
type InviteValidationErr = {ok: false; status: number; code: string; message: string; field: 'invite_code'};
export type InviteValidation = InviteValidationOk | InviteValidationErr;

const failedAttempts = new Map<string, number[]>();
const FAIL_WINDOW_MS = 15 * 60_000;
const MAX_FAILS_PER_WINDOW = 15;

export const invitesEnabled = (): boolean =>
  process.env.DISABLE_INVITE_CODES !== '1' && process.env.REQUIRE_INVITE_CODE !== '0';

const normalizeCode = (raw: unknown): string =>
  String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 64);

const sha256 = (value: string): Buffer => createHash('sha256').update(value, 'utf8').digest();

const safeMatch = (candidate: string, expected: string): boolean =>
  timingSafeEqual(sha256(candidate), sha256(expected));

const codesFilePath = (): string =>
  path.resolve(process.env.INVITE_CODES_FILE ?? DEFAULT_CODES_FILE);

const stateFilePath = (): string => {
  const jobsDir = path.resolve(process.env.JOBS_DIR ?? path.join(ROOT, 'jobs'));
  return path.resolve(process.env.INVITE_STATE_FILE ?? path.join(jobsDir, 'invite-usage.json'));
};

function writeJsonAtomic(file: string, data: unknown): void {
  mkdirSync(path.dirname(file), {recursive: true});
  const payload = JSON.stringify(data, null, 2) + '\n';
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, payload, 'utf8');
  try {
    renameSync(tmp, file);
  } catch {
    writeFileSync(file, payload, 'utf8');
  }
}

function readUsageMap(file: string): Record<string, {used_at: string; job_id: string}> {
  if (!existsSync(file)) return {};
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

type LoadedStore = {
  entries: InviteEntry[];
  save: (entries: InviteEntry[], consumed: InviteEntry) => void;
};

function loadStore(): LoadedStore {
  const envRaw = process.env.INVITE_CODES?.trim();
  if (envRaw) {
    const statePath = stateFilePath();
    const usage = readUsageMap(statePath);
    const entries: InviteEntry[] = envRaw
      .split(',')
      .map((s) => normalizeCode(s))
      .filter(Boolean)
      .map((code) => ({
        code,
        used: Boolean(usage[code]),
        used_at: usage[code]?.used_at ?? null,
        job_id: usage[code]?.job_id ?? null,
      }));
    return {
      entries,
      save: (_all, consumed) => {
        const next = readUsageMap(statePath);
        next[consumed.code] = {used_at: consumed.used_at ?? new Date().toISOString(), job_id: consumed.job_id ?? ''};
        writeJsonAtomic(statePath, next);
      },
    };
  }

  const jsonPath = codesFilePath();
  if (existsSync(jsonPath)) {
    try {
      const parsed = JSON.parse(readFileSync(jsonPath, 'utf8'));
      const rawList: unknown[] = Array.isArray(parsed?.codes) ? parsed.codes : Array.isArray(parsed) ? parsed : [];
      const entries: InviteEntry[] = rawList
        .map((item: any): InviteEntry | null => {
          const code = normalizeCode(typeof item === 'string' ? item : item?.code);
          if (!code) return null;
          return {
            code,
            used: Boolean(item?.used),
            used_at: typeof item?.used_at === 'string' ? item.used_at : null,
            job_id: typeof item?.job_id === 'string' ? item.job_id : null,
          };
        })
        .filter((x): x is InviteEntry => x !== null);
      return {
        entries,
        save: (all) => writeJsonAtomic(jsonPath, {codes: all}),
      };
    } catch {
      return {entries: [], save: () => {}};
    }
  }

  if (existsSync(DEFAULT_TEXT_FILE)) {
    const lines = readFileSync(DEFAULT_TEXT_FILE, 'utf8').split(/\r?\n/);
    const statePath = stateFilePath();
    const usage = readUsageMap(statePath);
    const entries: InviteEntry[] = lines
      .map((l) => l.trim().toUpperCase())
      .filter((l) => /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(l))
      .map((code) => ({
        code,
        used: Boolean(usage[code]),
        used_at: usage[code]?.used_at ?? null,
        job_id: usage[code]?.job_id ?? null,
      }));
    return {
      entries,
      save: (_all, consumed) => {
        const next = readUsageMap(statePath);
        next[consumed.code] = {used_at: consumed.used_at ?? new Date().toISOString(), job_id: consumed.job_id ?? ''};
        writeJsonAtomic(statePath, next);
      },
    };
  }

  return {entries: [], save: () => {}};
}

function isBruteForceLimited(ip: string): boolean {
  const now = Date.now();
  const list = (failedAttempts.get(ip) ?? []).filter((t) => now - t < FAIL_WINDOW_MS);
  failedAttempts.set(ip, list);
  return list.length >= MAX_FAILS_PER_WINDOW;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const list = (failedAttempts.get(ip) ?? []).filter((t) => now - t < FAIL_WINDOW_MS);
  list.push(now);
  failedAttempts.set(ip, list);
}

export function extractInviteCode(req: http.IncomingMessage, body: Record<string, unknown>): string {
  const hdr = req.headers['x-invite-code'];
  const fromHeader = Array.isArray(hdr) ? hdr[0] : hdr;
  return normalizeCode(body?.invite_code ?? fromHeader ?? '');
}

export function validateInviteCode(rawCode: unknown, ip: string): InviteValidation {
  if (!invitesEnabled()) return {ok: true, code: ''};

  const store = loadStore();
  if (!store.entries.length) {
    return {
      ok: false,
      status: 503,
      code: 'invites_not_configured',
      message: 'Los códigos de invitación no están configurados en este estudio.',
      field: 'invite_code',
    };
  }

  if (isBruteForceLimited(ip)) {
    return {
      ok: false,
      status: 429,
      code: 'invite_rate_limited',
      message: 'Demasiados intentos con códigos inválidos. Intenta en unos minutos.',
      field: 'invite_code',
    };
  }

  const candidate = normalizeCode(rawCode);
  if (!candidate) {
    return {
      ok: false,
      status: 403,
      code: 'invite_required',
      message: 'Necesitas un código de invitación para crear tu video.',
      field: 'invite_code',
    };
  }

  const match = store.entries.find((e) => safeMatch(candidate, e.code));
  if (!match) {
    recordFailedAttempt(ip);
    return {
      ok: false,
      status: 403,
      code: 'invalid_invite',
      message: 'Ese código de invitación no es válido. Revísalo e intenta de nuevo.',
      field: 'invite_code',
    };
  }

  if (match.used) {
    return {
      ok: false,
      status: 403,
      code: 'invite_used',
      message: 'Ese código de invitación ya fue utilizado.',
      field: 'invite_code',
    };
  }

  return {ok: true, code: match.code};
}

export function consumeInviteCode(normalizedCode: string, jobId: string): boolean {
  if (!invitesEnabled() || !normalizedCode) return true;

  const store = loadStore();
  const match = store.entries.find((e) => safeMatch(normalizedCode, e.code));
  if (!match || match.used) return false;

  match.used = true;
  match.used_at = new Date().toISOString();
  match.job_id = jobId;
  store.save(store.entries, match);
  return true;
}
