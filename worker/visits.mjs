const siteOrigin = 'https://soulyix.space';
const sessionDuration = 30 * 60 * 1000;
const dayFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Almaty',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});
const tokenPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const headers = {
  'Access-Control-Allow-Origin': siteOrigin,
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
};

export default {
  async fetch(request, { DB }) {
    if (new URL(request.url).pathname !== '/visits') return new Response(null, { status: 404 });
    if (request.headers.get('Origin') !== siteOrigin) return new Response(null, { status: 403 });
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
    }

    try {
      const token = await request.text();
      if (token.length !== 36 || !tokenPattern.test(token)) {
        return new Response(null, { status: 400, headers });
      }
      const now = Date.now();
      const day = dayFormat.format(now);
      const cutoff = now - sessionDuration;

      // The batch makes the session check and both counter updates atomic.
      const [, , , result] = await DB.batch([
        DB.prepare(`
          UPDATE visit_totals
          SET total = total + 1,
              today = CASE WHEN day = ?1 THEN today + 1 WHEN day < ?1 THEN 1 ELSE today END,
              day = max(day, ?1)
          WHERE id = 1 AND NOT EXISTS (
            SELECT 1 FROM visit_sessions WHERE token = ?2 AND last_seen > ?3
          )
        `).bind(day, token, cutoff),
        DB.prepare(`
          INSERT INTO visit_sessions (token, last_seen) VALUES (?1, ?2)
          ON CONFLICT (token) DO UPDATE SET last_seen = max(last_seen, excluded.last_seen)
        `).bind(token, now),
        DB.prepare('DELETE FROM visit_sessions WHERE last_seen <= ?1').bind(cutoff),
        DB.prepare(`
          SELECT CASE WHEN day = ?1 THEN today ELSE 0 END AS today, total
          FROM visit_totals WHERE id = 1
        `).bind(day)
      ]);
      return Response.json(result.results[0], { headers });
    } catch {
      return new Response(null, { status: 503, headers });
    }
  }
};
