// Vercel Serverless Function: api/recommended.js (CommonJS, zero dependencies)
// Fetches 11-column Google Sheet stats & teacher-curated KWLD entries via Apps Script GET (with optional GViz fallback)

function parseGviz(rawText) {
  const match = rawText.match(/google\.visualization\.Query\.setResponse\(([\s\S]+)\);?/);
  if (!match) return null;
  const json = JSON.parse(match[1]);
  const rows = json?.table?.rows || [];
  const stats = { total: 0, K: 0, W: 0, L: 0, D: 0 };
  const kwld = { K: [], W: [], L: [], D: [] };

  for (const r of rows) {
    const c = r.c || [];
    const studentName = String(c[1]?.v || '').trim();
    const stage = String(c[2]?.v || '').trim().toUpperCase();
    const question = String(c[4]?.v || '').trim();
    const answer = String(c[5]?.v || '').trim();
    const topic = String(c[6]?.v || '').trim();
    if (!studentName && !question) continue;

    stats.total++;
    if (stage === 'K' || stage === 'W' || stage === 'L' || stage === 'D') {
      stats[stage]++;
    }

    const entry = { studentName, kwldStage: stage, question, answer, topic };
    if (c[7]?.v === true) kwld.K.push(entry);
    if (c[8]?.v === true) kwld.W.push(entry);
    if (c[9]?.v === true) kwld.L.push(entry);
    if (c[10]?.v === true) kwld.D.push(entry);
  }

  return {
    status: 'ok',
    stats,
    kwld,
    recommended: [...kwld.W, ...kwld.K, ...kwld.L, ...kwld.D],
    discoveries: kwld.D
  };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const empty = {
    status: 'ok',
    stats: { total: 0, K: 0, W: 0, L: 0, D: 0 },
    kwld: { K: [], W: [], L: [], D: [] },
    recommended: [],
    discoveries: []
  };

  try {
    const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
    if (webhookUrl) {
      const r = await fetch(webhookUrl, { method: 'GET' });
      if (r.ok) {
        const data = await r.json();
        if (data && data.kwld) {
          return res.status(200).json({
            status: 'ok',
            stats: data.stats || empty.stats,
            kwld: data.kwld || empty.kwld,
            recommended: data.recommended || [],
            discoveries: data.discoveries || (data.kwld?.D || [])
          });
        }
      }
    }

    const sheetId = process.env.GOOGLE_SHEET_ID;
    if (sheetId) {
      const gvizUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:json`;
      const gRes = await fetch(gvizUrl);
      if (gRes.ok) {
        const parsed = parseGviz(await gRes.text());
        if (parsed) return res.status(200).json(parsed);
      }
    }

    return res.status(200).json(empty);
  } catch (err) {
    console.error('recommended.js error:', err);
    return res.status(200).json(empty);
  }
};
