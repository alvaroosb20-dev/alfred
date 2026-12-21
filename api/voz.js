// Alfred — voz realista con ElevenLabs. La clave nunca llega al móvil.
// GET /api/voz?t=texto&k=clave  -> audio en streaming (empieza a sonar enseguida)
// POST /api/voz {texto}         -> audio completo
// Variables: ELEVENLABS_API_KEY (Secret), opcional ELEVENLABS_VOICE_ID y ELEVENLABS_MODELO.

const VOZ = () => process.env.ELEVENLABS_VOICE_ID || 'nPczCjzI2devNBz1zQrb'; // voz por defecto permitida en el plan gratis
const MODELO = () => process.env.ELEVENLABS_MODELO || 'eleven_flash_v2_5';   // el más rápido

export default async function handler(req, res) {
  const get = req.method === 'GET';
  if (!get && req.method !== 'POST') return res.status(405).json({ error: 'Solo GET o POST' });

  const clave = process.env.ALFRED_CLAVE;
  const enviada = get ? req.query?.k : req.headers['x-alfred-clave'];
  if (clave && enviada !== clave) return res.status(401).json({ error: 'clave' });
  if (!process.env.ELEVENLABS_API_KEY) return res.status(501).json({ error: 'sin ElevenLabs' });

  const texto = String((get ? req.query?.t : req.body?.texto) || '').slice(0, 2500).trim();
  if (!texto) return res.status(400).json({ error: 'Sin texto' });

  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOZ())}/stream?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({
        text: texto,
        model_id: MODELO(),
        language_code: 'es',
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true }
      })
    });
    if (!r.ok || !r.body) {
      let msg = 'Error de ElevenLabs';
      try { const d = await r.json(); msg = String(d?.detail?.message || d?.detail || msg); } catch (e) {}
      return res.status(502).json({ error: msg });
    }
    res.statusCode = 200;
    res.setHeader('content-type', 'audio/mpeg');
    res.setHeader('cache-control', 'no-store');
    // Se reenvía el audio a trozos según llega, para que el iPhone empiece a reproducir ya.
    const lector = r.body.getReader();
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    return res.end();
  } catch (e) {
    if (!res.headersSent) return res.status(502).json({ error: 'No pude contactar con ElevenLabs' });
    return res.end();
  }
}
