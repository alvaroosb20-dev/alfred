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

  // Voz de Alfred. Para usar la de la librería (wym3FKcBifj7JI0qmZjy) hace falta plan de pago: ponla en ELEVENLABS_VOICE_ID.
  const voz = process.env.ELEVENLABS_VOICE_ID || 'nPczCjzI2devNBz1zQrb';
  // Voz por defecto de ElevenLabs, permitida en el plan gratis (por si la elegida es de la librería)
  const respaldo = process.env.ELEVENLABS_VOICE_RESPALDO || 'nPczCjzI2devNBz1zQrb';

  const pedir = id => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(id)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: texto,
      model_id: process.env.ELEVENLABS_MODELO || 'eleven_multilingual_v2',
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true }
    })
  });
  const error = async r => { try { const d = await r.json(); return String(d?.detail?.message || d?.detail || 'Error de ElevenLabs'); } catch (e) { return 'Error de ElevenLabs'; } };

  try {
    let r = await pedir(voz);
    if (!r.ok) {
      const msg = await error(r);
      if (/library voices|upgrade/i.test(msg) && respaldo !== voz) {
        r = await pedir(respaldo);
        if (!r.ok) return res.status(502).json({ error: await error(r) });
        res.setHeader('x-alfred-voz', 'respaldo');
      } else {
        return res.status(502).json({ error: msg });
      }
    }
    const audio = Buffer.from(await r.arrayBuffer());
    res.setHeader('content-type', 'audio/mpeg');
    res.setHeader('cache-control', 'no-store');
    return res.status(200).send(audio);
  } catch (e) {
    return res.status(502).json({ error: 'No pude contactar con ElevenLabs' });
  }
}
