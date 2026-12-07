export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

const ALLOWED_TABLES = new Set([
  'settings',
  'inventory',
  'orders',
  'customers',
  'aura_ledger',
  'reels',
  'dm_threads',
]);

const TABLE_SCHEMAS: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY,
    key TEXT,
    fxRate REAL DEFAULT 14500,
    adPoolUsd REAL DEFAULT 40,
    adBudgetCapUsd REAL DEFAULT 40,
    totalBudgetCapUsd REAL DEFAULT 200,
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS inventory (
    id TEXT PRIMARY KEY,
    sku TEXT,
    title TEXT,
    brand TEXT,
    category TEXT,
    gender TEXT,
    weekNumber INTEGER DEFAULT 1,
    size TEXT,
    pitToPitCm REAL DEFAULT 0,
    lengthCm REAL DEFAULT 0,
    condition TEXT,
    costUsd REAL DEFAULT 0,
    priceUsd REAL DEFAULT 0,
    washed INTEGER DEFAULT 1,
    steamed INTEGER DEFAULT 1,
    hasFlaws INTEGER DEFAULT 0,
    status TEXT DEFAULT 'available',
    photoUrl TEXT DEFAULT '',
    linkedReelId TEXT DEFAULT '',
    linkedPostUrl TEXT DEFAULT '',
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    orderCode TEXT,
    itemId TEXT,
    customerId TEXT,
    igHandle TEXT,
    phone TEXT,
    district TEXT,
    customDistrict TEXT,
    arabicAddress TEXT,
    priceUsd REAL DEFAULT 0,
    deliveryFeeUsd REAL DEFAULT 0,
    deliveryLoop TEXT DEFAULT 'thursday',
    assignedCourier TEXT DEFAULT 'Omar',
    customCourierName TEXT DEFAULT '',
    status TEXT DEFAULT 'confirmed',
    source TEXT DEFAULT 'ig_dm',
    sourceReelId TEXT DEFAULT '',
    pingSent INTEGER DEFAULT 0,
    pingConfirmed INTEGER DEFAULT 0,
    loggedBy TEXT DEFAULT '',
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    igHandle TEXT,
    name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    district TEXT DEFAULT 'Mezzeh',
    arabicAddress TEXT DEFAULT '',
    auraPoints INTEGER DEFAULT 0,
    noShowCount INTEGER DEFAULT 0,
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS aura_ledger (
    id TEXT PRIMARY KEY,
    customerId TEXT,
    orderId TEXT DEFAULT '',
    points INTEGER DEFAULT 0,
    reason TEXT DEFAULT '',
    loggedBy TEXT DEFAULT '',
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS reels (
    id TEXT PRIMARY KEY,
    code TEXT,
    title TEXT,
    reelUrl TEXT DEFAULT '',
    reelCode TEXT DEFAULT '',
    syncState TEXT DEFAULT 'awaiting_ig_sync',
    status TEXT DEFAULT 'organic',
    spendUsd REAL DEFAULT 0,
    reach INTEGER DEFAULT 0,
    saves INTEGER DEFAULT 0,
    shares INTEGER DEFAULT 0,
    dms INTEGER DEFAULT 0,
    boostHistory TEXT DEFAULT '[]',
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS dm_threads (
    id TEXT PRIMARY KEY,
    igHandle TEXT,
    lastMessage TEXT DEFAULT '',
    timeAgo TEXT DEFAULT 'Now',
    unanswered INTEGER DEFAULT 1,
    storyPending INTEGER DEFAULT 0,
    auraApproved INTEGER DEFAULT 0,
    source TEXT DEFAULT 'ig_dm',
    sourceReelId TEXT DEFAULT '',
    reelCode TEXT DEFAULT '',
    district TEXT DEFAULT 'Mezzeh',
    phone TEXT DEFAULT '',
    arabicAddress TEXT DEFAULT '',
    messages TEXT DEFAULT '[]',
    created TEXT DEFAULT (datetime('now')),
    updated TEXT DEFAULT (datetime('now'))
  )`,
];

let schemaInitialized = false;

async function ensureSchema(db: D1Database) {
  if (schemaInitialized) return;
  await db.batch(TABLE_SCHEMAS.map((sql) => db.prepare(sql)));
  schemaInitialized = true;
}

function serializeValue(val: unknown): unknown {
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (Array.isArray(val) || (val && typeof val === 'object')) return JSON.stringify(val);
  return val ?? '';
}

function hydrateRow(table: string, row: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...row };
  const boolCols = [
    'washed', 'steamed', 'hasFlaws', 'pingSent',
    'pingConfirmed', 'unanswered', 'storyPending', 'auraApproved',
  ];
  for (const col of boolCols) {
    if (col in out) out[col] = Boolean(out[col]);
  }
  if (table === 'reels' && typeof out.boostHistory === 'string') {
    try {
      out.boostHistory = JSON.parse(out.boostHistory);
    } catch {
      out.boostHistory = [];
    }
  }
  if (table === 'dm_threads' && typeof out.messages === 'string') {
    try {
      out.messages = JSON.parse(out.messages);
    } catch {
      out.messages = [];
    }
  }
  return out;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      try {
        await ensureSchema(env.DB);

        if (url.pathname === '/api/health') {
          return Response.json({ code: 200, ok: true });
        }

        const match = url.pathname.match(/^\/api\/([a-z_]+)(?:\/([^/]+))?$/);
        if (match && ALLOWED_TABLES.has(match[1])) {
          const table = match[1];
          const id = match[2];

          if (request.method === 'GET' && !id) {
            const filter = url.searchParams.get('filter') || '';
            const keyMatch = filter.match(/^key\s*=\s*"([^"]+)"$/);
            const stmt = keyMatch
              ? env.DB.prepare(`SELECT * FROM ${table} WHERE key = ? ORDER BY created DESC`).bind(keyMatch[1])
              : env.DB.prepare(`SELECT * FROM ${table} ORDER BY created DESC`);
            const { results } = await stmt.all<Record<string, unknown>>();
            return Response.json((results || []).map((r) => hydrateRow(table, r)));
          }

          if (request.method === 'POST' && !id) {
            const body = await request.json<Record<string, unknown>>();
            const recordId = String(body.id || crypto.randomUUID().replace(/-/g, '').slice(0, 15));
            const entries = Object.entries(body).filter(([k]) => k !== 'id');
            const cols = ['id', ...entries.map(([k]) => k)];
            const placeholders = cols.map(() => '?').join(', ');
            const vals = [recordId, ...entries.map(([, v]) => serializeValue(v))];

            await env.DB.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`)
              .bind(...vals)
              .run();

            const created = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`)
              .bind(recordId)
              .first<Record<string, unknown>>();
            return Response.json(hydrateRow(table, created || { id: recordId, ...body }), { status: 201 });
          }

          if (request.method === 'PATCH' && id) {
            const body = await request.json<Record<string, unknown>>();
            const entries = Object.entries(body).filter(([k]) => k !== 'id');
            if (entries.length > 0) {
              const setClause = [...entries.map(([k]) => `${k} = ?`), `updated = datetime('now')`].join(', ');
              const vals = [...entries.map(([, v]) => serializeValue(v)), id];
              await env.DB.prepare(`UPDATE ${table} SET ${setClause} WHERE id = ?`).bind(...vals).run();
            }
            const updated = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`)
              .bind(id)
              .first<Record<string, unknown>>();
            return Response.json(hydrateRow(table, updated || { id, ...body }));
          }

          if (request.method === 'DELETE' && id) {
            await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
            return Response.json({ deleted: true, id });
          }
        }

        return Response.json({ error: 'Not Found' }, { status: 404 });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return Response.json({ error: message }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
