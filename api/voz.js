// Alfred — voz realista con ElevenLabs. La clave nunca llega al móvil.
// Variables de entorno en Vercel:
//   ELEVENLABS_API_KEY   -> tu clave de elevenlabs.io (Secret)
//   ELEVENLABS_VOICE_ID  -> opcional: el ID de la voz que elijas en ElevenLabs

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' });

  const clave = process.env.ALFRED_CLAVE;
  if (clave && req.headers['x-alfred-clave'] !== clave) return res.status(401).json({ error: 'clave' });
  if (!process.env.ELEVENLABS_API_KEY) return res.status(501).json({ error: 'sin ElevenLabs' });

  const texto = String(req.body?.texto || '').slice(0, 2500).trim();
  if (!texto) return res.status(400).json({ error: 'Sin texto' });

  const voz = process.env.ELEVENLABS_VOICE_ID || 'wym3FKcBifj7JI0qmZjy';
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voz)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'content-type': 'application/json',
        accept: 'audio/mpeg'
      },
      body: JSON.stringify({
        text: texto,
        model_id: process.env.ELEVENLABS_MODELO || 'eleven_multilingual_v2',
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true }
      })
    });
    if (!r.ok) {
      let msg = 'Error de ElevenLabs';
      try { const d = await r.json(); msg = d?.detail?.message || d?.detail || msg; } catch (e) {}
      return res.status(502).json({ error: String(msg) });
    }
    const audio = Buffer.from(await r.arrayBuffer());
    res.setHeader('content-type', 'audio/mpeg');
    res.setHeader('cache-control', 'no-store');
    return res.status(200).send(audio);
  } catch (e) {
    return res.status(502).json({ error: 'No pude contactar con ElevenLabs' });
  }
}
