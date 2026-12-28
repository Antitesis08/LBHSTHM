import fs from 'fs';
import path from 'path';

const PRESENCE_FILE = path.join(process.cwd(), 'backups', 'session-presence.json');
const ONLINE_WINDOW_MS = 2 * 60 * 1000; // 2 menit terakhir dianggap sedang aktif (online)
const WRITE_THROTTLE_MS = 15 * 1000; // hindari tulis disk terlalu sering

function loadStore() {
  if (!globalThis.__lbhSessionPresence) {
    let initial = {};
    try {
      if (fs.existsSync(PRESENCE_FILE)) {
        initial = JSON.parse(fs.readFileSync(PRESENCE_FILE, 'utf-8')) || {};
      }
    } catch {
      initial = {};
    }
    globalThis.__lbhSessionPresence = initial;
    globalThis.__lbhSessionLastWrite = 0;
  }
  return globalThis.__lbhSessionPresence;
}

function persistStore(force = false) {
  const now = Date.now();
  if (!force && now - (globalThis.__lbhSessionLastWrite || 0) < WRITE_THROTTLE_MS) return;
  if (globalThis.__lbhSessionWriteInFlight && !force) return;

  globalThis.__lbhSessionLastWrite = now;
  globalThis.__lbhSessionWriteInFlight = true;
  const snapshot = JSON.stringify(loadStore(), null, 2);
  const dir = path.dirname(PRESENCE_FILE);

  fs.promises
    .mkdir(dir, { recursive: true })
    .then(() => fs.promises.writeFile(PRESENCE_FILE, snapshot, 'utf-8'))
    .catch(() => {
      // Abaikan jika filesystem sedang sibuk
    })
    .finally(() => {
      globalThis.__lbhSessionWriteInFlight = false;
    });
}

export function touchUserSession(userId, forcePersist = false) {
  if (!userId) return;
  const store = loadStore();
  store[userId] = {
    lastActiveAt: new Date().toISOString(),
    isLoggedOut: false,
  };
  persistStore(forcePersist);
}

export function markUserLoggedOut(userId) {
  if (!userId) return;
  const store = loadStore();
  store[userId] = {
    lastActiveAt: new Date().toISOString(),
    isLoggedOut: true,
  };
  persistStore(true);
}

export function getUserSessionStatus(userId) {
  const store = loadStore();
  const entry = store[userId];
  if (!entry || !entry.lastActiveAt) {
    return { isOnline: false, lastSeenAt: null };
  }
  const diff = Date.now() - new Date(entry.lastActiveAt).getTime();
  const isOnline = !entry.isLoggedOut && diff >= 0 && diff <= ONLINE_WINDOW_MS;
  return {
    isOnline,
    lastSeenAt: entry.lastActiveAt,
  };
}
