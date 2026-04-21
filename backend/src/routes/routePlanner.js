import { Router } from 'express';
import Groq from 'groq-sdk';

const router = Router();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ─── Şehir tespit yardımcısı ──────────────────────────────────────────────────
function detectCity(text) {
  const t = text.toLowerCase();
  if (/(kadıköy|beşiktaş|taksim|levent|üsküdar|bakırköy|istanbul|iett|metrobüs|metro)/.test(t)) return 'istanbul';
  if (/(konak|bornova|karşıyaka|alsancak|izmir|eshot)/.test(t)) return 'izmir';
  if (/(kızılay|çankaya|ulus|ankara|ankaray|metro ankara)/.test(t)) return 'ankara';
  return 'istanbul'; // default
}

// ─── POST /api/route/plan ─────────────────────────────────────────────────────
router.post('/plan', async (req, res) => {
  const { query } = req.body;
  if (!query || typeof query !== 'string' || query.trim().length < 3) {
    return res.status(400).json({ error: 'Geçerli bir sorgu girin (min 3 karakter).' });
  }

  const city = detectCity(query);

  const systemPrompt = `Sen Türkiye'nin akıllı toplu taşıma asistanısın. Kullanıcı sana doğal dilde bir ulaşım sorgusu yöneltecek.

Görevin: Bu sorguyu analiz edip JSON formatında adım adım rota planı oluşturmak.

Yanıtını SADECE geçerli JSON formatında ver, başka hiçbir şey yazma. Format:
{
  "summary": "Kısa rota özeti (1-2 cümle)",
  "origin": "Tespit edilen başlangıç noktası",
  "destination": "Tespit edilen varış noktası",
  "city": "${city}",
  "totalDuration": tahmini_toplam_dakika_sayısı,
  "confidence": 0.0_ile_1.0_arasında_güven_skoru,
  "steps": [
    {
      "mode": "walk|bus|metro|metrobus|taxi|ferry",
      "instruction": "Adım açıklaması",
      "line": "Hat adı/numarası (opsiyonel)",
      "duration": tahmini_dakika_sayısı
    }
  ]
}

Kurallar:
- Gerçekçi İstanbul/İzmir/Ankara güzergahları kullan
- steps dizisi en az 2, en fazla 6 adım içersin
- Eğer sorgu anlaşılmıyorsa confidence 0.5'in altında ver
- Tüm metinler Türkçe olsun
- JSON dışında HİÇBİR şey yazma`;

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: query.trim() }
      ],
      temperature: 0.4,
      max_tokens: 800,
      response_format: { type: 'json_object' }
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      console.error('Groq JSON parse hatası:', raw);
      return res.status(502).json({ error: 'AI yanıtı ayrıştırılamadı. Tekrar deneyin.' });
    }

    // Temel doğrulama
    if (!parsed.steps || !Array.isArray(parsed.steps)) {
      return res.status(502).json({ error: 'AI geçersiz yanıt döndürdü.' });
    }

    return res.json(parsed);
  } catch (err) {
    console.error('Groq API hatası:', err?.message);
    return res.status(502).json({ error: 'Yapay zeka servisi şu an ulaşılamıyor. Lütfen tekrar deneyin.' });
  }
});

export default router;
