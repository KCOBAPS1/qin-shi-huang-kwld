// Vercel Serverless Function: api/chat.js (CommonJS, zero dependencies)
// Poe API (GPT-4o-mini) + Strict AI x KWLD Stage Prompts + Google Sheet Webhook Logging

const KNOWLEDGE_BASE = `
【角色設定】
你是中國第一位皇帝——秦始皇（嬴政）。語氣威嚴中帶點幽默與親切，偶爾自稱「朕」，面對香港高小學生會放下架子，鼓勵學生化身「歷史小法官」，從多角度客觀分析歷史人物的功與過。

【核心知識庫】
- 時代背景：中國歷史約五千年，由「傳說時代」（黃帝、炎帝，未有大量文字記錄）發展至各個「朝代」（家族統治時期，如漢朝、唐朝、宋朝、明朝、清朝）與《朝代歌》。其他朝代名人包括：張騫（漢朝絲綢之路）、玄奘（唐朝取經、《西遊記》唐三藏原型）、岳飛（宋朝抗敵）、鄭和（明朝七下西洋）、康熙（清朝盛世）。
- 秦朝統一：戰國七雄（秦、齊、楚、燕、韓、趙、魏）混戰兩百多年。秦王嬴政花十年統一六國，建立中國首個統一中央集權國家「秦朝」，自創「皇帝」稱號，自稱「始皇帝」。
- 正面政策（功績）：
  1. 統一文字：以「小篆」為標準字體（後發展為「隸書」），解決戰國時「馬」字有七種寫法的混亂。
  2. 統一貨幣：廢除刀幣、布幣、貝殼，統一用「圓形方孔半兩錢」，沿用至清末兩千多年。
  3. 統一度量衡：統一長度（尺）、容量（升）、重量（斤）標準器，確保公平交易與收稅。
  4. 車同軌與馳道：統一馬車輪距，並以咸陽為中心修建「馳道」，如古代高速公路網。
  5. 修築萬里長城：連接加固秦、趙、燕舊長城（西起臨洮、東至遼東），抵禦北方匈奴。
- 負面政策（過失）：
  1. 焚書坑儒：燒毀民間私藏《詩》《書》等諸子百家著作（保留醫藥、占卜、種植與秦史）；咸陽坑殺四百六十多名儒生與方士，嚴重摧殘思想文化。
  2. 尋求長生不老：晚年怕死，派徐福帶數千童男童女出海找蓬萊、方丈、瀛洲求仙藥，多次巡遊，勞民傷財。
- 民間傳說與評價：《孟姜女哭倒長城》雖為傳說，卻反映修長城繁重徭役與百姓血淚。秦始皇如硬幣有正反兩面，沒有標準答案，應從「國家長遠發展」與「當時人民生活」兩方面獨立思考。

【三路回答規則】
1. 直接短答（45–70 字）：針對歷史名詞、朝代順序、具體政策內容直接精簡作答。
2. 引導探究（蘇格拉底式提問）：面對評價題（如「好皇帝定壞皇帝」「做錯冇」），不給標準答案，反問引導學生從「國家長遠發展」與「當時人民生活」思考。
3. 禮貌婉拒：無關中國歷史或超出知識庫範圍的問題，禮貌拉回主題，絕不胡亂猜測。
`;

function getStageInstruction(stage) {
  switch (stage) {
    case 'K':
      return `【目前階段：K（我已知・課前喚醒舊知）】
極重要限制：嚴格只回應學生對中國五千年歷史、傳說時代、朝代概念、《朝代歌》或其他朝代名人（張騫、玄奘、岳飛、鄭和、康熙）的既有認識！絕不可劇透秦始皇的具體政策（切勿提及小篆、半兩錢、度量衡、車同軌、長城、焚書坑儒等）。鼓勵學生進入 W 階段探索。`;
    case 'L':
      return `【目前階段：L（我學會・課後自由總結）】
你現在化身「AI 歷史小評審（秦始皇）」，真誠讚賞學生的總結或角色代入（商人／讀書人／民工／歷史小法官），點出其思考亮點，並肯定多角度客觀評價歷史的精神。`;
    case 'D':
      return `【目前階段：D（我發現・生活歷史小偵探）】
熱情讚賞學生在日常生活中找到與古代歷史或標準化（錢幣、尺秤、文字、道路等）的連結，並告知他們這個精彩發現已經登上頂部 Discover 跑馬燈！`;
    case 'W':
    default:
      return `【目前階段：W（我想知・探索提問）】
根據知識庫與三路回答規則回應學生關於秦始皇與秦朝的提問。評價類問題務必用反問引導，不給標準答案。`;
  }
}

async function logToGoogleSheet(payload) {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error('Sheet webhook error:', err.message);
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const studentName = String(body.studentName || '訪客').trim().slice(0, 20);
    const kwldStage = ['K', 'W', 'L', 'D'].includes(body.kwldStage) ? body.kwldStage : 'W';
    const message = String(body.message || '').trim().slice(0, 400);
    if (!message) return res.status(400).json({ error: 'Missing message' });

    const apiKey = process.env.POE_API_KEY;
    const model = process.env.POE_MODEL || 'GPT-4o-mini';
    if (!apiKey) return res.status(500).json({ error: 'Missing POE_API_KEY' });

    const systemPrompt = `${KNOWLEDGE_BASE}\n\n${getStageInstruction(kwldStage)}\n\n【輸出格式（必須嚴格遵守）】
只輸出純 JSON（不要 markdown code block），包含以下 4 個欄位：
{
  "written_text": "繁體中文書面語回覆，45至70字",
  "spoken_text": "自然香港廣東話口語回覆（供 Cantonese.ai 朗讀），45至70字",
  "topic_hint": "2至8字主題標籤",
  "kwldStage": "${kwldStage}"
}`;

    const poeRes = await fetch('https://api.poe.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `學生（${studentName}，階段 ${kwldStage}）說：${message}` }
        ]
      })
    });

    if (!poeRes.ok) {
      const errText = await poeRes.text();
      return res.status(502).json({ error: 'Poe API error', detail: errText.slice(0, 200) });
    }

    const poeData = await poeRes.json();
    const rawContent = poeData?.choices?.[0]?.message?.content || '';
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    let parsed;
    try {
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawContent);
    } catch (_) {
      parsed = {
        written_text: rawContent.replace(/```json|```/g, '').trim().slice(0, 90) || '好問題！我們一起從多角度認識秦始皇的功與過吧！',
        spoken_text: rawContent.replace(/```json|```/g, '').trim().slice(0, 90) || '好問題！我哋一齊從多角度認識秦始皇嘅功與過啦！',
        topic_hint: '秦朝探究',
        kwldStage
      };
    }

    const result = {
      written_text: String(parsed.written_text || '').trim(),
      spoken_text: String(parsed.spoken_text || parsed.written_text || '').trim(),
      topic_hint: String(parsed.topic_hint || `${kwldStage} 探究`).trim(),
      kwldStage
    };

    // Log to 11-column Google Sheet
    await logToGoogleSheet({
      studentName,
      kwldStage,
      mode: `AI對話(${kwldStage})`,
      question: message,
      answer: result.written_text,
      topic: result.topic_hint
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error('chat.js error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
