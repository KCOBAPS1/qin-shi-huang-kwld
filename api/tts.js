// Vercel Serverless Function: api/tts.js (CommonJS, zero dependencies)
// Cantonese.ai TTS (model_id: "8-3", language: "cantonese", output_extension: "mp3")

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const text = String(body.text || '').trim().slice(0, 120);
    if (!text) return res.status(400).json({ error: 'Missing text' });

    const apiKey = process.env.CANTONESE_AI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Missing CANTONESE_AI_API_KEY' });

    const payload = {
      api_key: apiKey,
      text,
      model_id: '8-3',
      language: 'cantonese',
      output_extension: 'mp3',
      frame_rate: '24000',
      speed: 1.0,
      pitch: 0
    };

    const voiceId = (process.env.CANTONESE_AI_VOICE_ID || '').trim();
    if (voiceId) {
      payload.voice_id = voiceId;
    }

    const ttsRes = await fetch('https://cantonese.ai/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg, application/octet-stream, */*'
      },
      body: JSON.stringify(payload)
    });

    if (!ttsRes.ok) {
      const errTxt = await ttsRes.text();
      return res.status(502).json({ error: 'Cantonese.ai TTS error', detail: errTxt.slice(0, 200) });
    }

    const arrayBuf = await ttsRes.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(buf);
  } catch (err) {
    console.error('tts.js error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
