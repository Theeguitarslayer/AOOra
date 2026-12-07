export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/products' && request.method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT * FROM products ORDER BY created_at DESC'
      ).all();
      return Response.json(results);
    }

    if (url.pathname === '/api/products' && request.method === 'POST') {
      const body = await request.json<{
        name: string;
        size?: string;
        color?: string;
        price?: number;
        stock?: number;
      }>();
      const id = crypto.randomUUID();
      await env.DB.prepare(
        'INSERT INTO products (id, name, size, color, price, stock) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(id, body.name, body.size ?? '', body.color ?? '', body.price ?? 0, body.stock ?? 0)
        .run();
      return Response.json({ id }, { status: 201 });
    }

    if (url.pathname === '/api/orders' && request.method === 'GET') {
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders ORDER BY created_at DESC'
      ).all();
      return Response.json(results);
    }

    if (url.pathname === '/api/orders' && request.method === 'POST') {
      const body = await request.json<{
        customer_handle: string;
        product_id?: string | null;
        quantity?: number;
        notes?: string;
      }>();
      const id = crypto.randomUUID();
      await env.DB.prepare(
        'INSERT INTO orders (id, customer_handle, product_id, quantity, notes) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(id, body.customer_handle, body.product_id ?? null, body.quantity ?? 1, body.notes ?? '')
        .run();
      return Response.json({ id }, { status: 201 });
    }

    return env.ASSETS.fetch(request);
  },
};
