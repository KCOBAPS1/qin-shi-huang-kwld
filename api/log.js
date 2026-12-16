// Vercel Serverless Function: api/log.js (CommonJS, zero dependencies)
// Forwards W preset activity clicks and offline fallback records to Google Sheet Webhook

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
    if (!webhookUrl) return res.status(200).json({ status: 'skipped', reason: 'No GOOGLE_SHEET_WEBHOOK_URL' });

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const payload = {
      studentName: String(body.studentName || '訪客').trim().slice(0, 20),
      kwldStage: ['K', 'W', 'L', 'D'].includes(body.kwldStage) ? body.kwldStage : 'W',
      mode: String(body.mode || '系統紀錄').trim().slice(0, 30),
      question: String(body.question || '').trim().slice(0, 400),
      answer: String(body.answer || '').trim().slice(0, 500),
      topic: String(body.topic || '').trim().slice(0, 40)
    };

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error('log.js error:', err);
    return res.status(500).json({ error: 'Failed to log' });
  }
};
