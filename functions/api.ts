export interface Env {
  DB: D1Database;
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

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const path = url.pathname;

  if (path === '/api/health' || path === '/health') {
    return Response.json({ code: 200, ok: true });
  }

  // Handle /api/tablename or /api/tablename/id
  const match = path.match(/^\/api\/([a-z_]+)(?:\/([^/]+))?$/);
  if (match && ALLOWED_TABLES.has(match[1])) {
    const table = match[1];
    const id = match[2];

    if (context.request.method === 'GET' && !id) {
      const filter = url.searchParams.get('filter') || '';
      const keyMatch = filter.match(/^key\s*=\s*"([^"]+)"$/);
      const stmt = keyMatch
        ? context.env.DB.prepare(`SELECT * FROM ${table} WHERE key = ? ORDER BY created DESC`).bind(keyMatch[1])
        : context.env.DB.prepare(`SELECT * FROM ${table} ORDER BY created DESC`);
      const { results } = await stmt.all<Record<string, unknown>>();
      return Response.json((results || []).map((r) => hydrateRow(table, r)));
    }

    if (context.request.method === 'POST' && !id) {
      const body = await context.request.json<Record<string, unknown>>();
      const recordId = String(body.id || crypto.randomUUID().replace(/-/g, '').slice(0, 15));
      const entries = Object.entries(body).filter(([k]) => k !== 'id');
      const cols = ['id', ...entries.map(([k]) => k)];
      const placeholders = cols.map(() => '?').join(', ');
      const vals = [recordId, ...entries.map(([, v]) => serializeValue(v))];

      await context.env.DB.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`)
        .bind(...vals)
        .run();

      const created = await context.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`)
        .bind(recordId)
        .first<Record<string, unknown>>();
      return Response.json(hydrateRow(table, created || { id: recordId, ...body }), { status: 201 });
    }

    if (context.request.method === 'PATCH' && id) {
      const body = await context.request.json<Record<string, unknown>>();
      const entries = Object.entries(body).filter(([k]) => k !== 'id');
      if (entries.length > 0) {
        const setClause = [...entries.map(([k]) => `${k} = ?`), `updated = datetime('now')`].join(', ');
        const vals = [...entries.map(([, v]) => serializeValue(v)), id];
        await context.env.DB.prepare(`UPDATE ${table} SET ${setClause} WHERE id = ?`).bind(...vals).run();
      }
      const updated = await context.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`)
        .bind(id)
        .first<Record<string, unknown>>();
      return Response.json(hydrateRow(table, updated || { id, ...body }));
    }

    if (context.request.method === 'DELETE' && id) {
      await context.env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
      return Response.json({ deleted: true, id });
    }
  }

  return new Response("Not Found", { status: 404 });
};
