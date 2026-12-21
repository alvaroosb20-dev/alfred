// Alfred — oído: convierte tu voz en texto con ElevenLabs (Scribe).
// Usa la misma ELEVENLABS_API_KEY que la voz.

export const config = { api: { bodyParser: { sizeLimit: '4mb' } } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' });

  const clave = process.env.ALFRED_CLAVE;
  if (clave && req.headers['x-alfred-clave'] !== clave) return res.status(401).json({ error: 'clave' });
  if (!process.env.ELEVENLABS_API_KEY) return res.status(501).json({ error: 'Falta ELEVENLABS_API_KEY en Vercel' });

  const b64 = String(req.body?.audio || '');
  const tipo = String(req.body?.tipo || 'audio/mp4');
  if (!b64) return res.status(400).json({ error: 'Sin audio' });

  const bytes = Buffer.from(b64, 'base64');
  if (bytes.length < 1500) return res.status(200).json({ texto: '' });

  const ext = tipo.includes('webm') ? 'webm' : tipo.includes('ogg') ? 'ogg' : tipo.includes('wav') ? 'wav' : 'mp4';
  const form = new FormData();
  form.append('model_id', process.env.ELEVENLABS_STT_MODELO || 'scribe_v1');
  form.append('language_code', 'spa');
  form.append('tag_audio_events', 'false');
  form.append('file', new Blob([bytes], { type: tipo }), `voz.${ext}`);

  try {
    const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
      body: form
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ error: String(d?.detail?.message || d?.detail || 'Error al transcribir') });
    return res.status(200).json({ texto: String(d.text || '').trim() });
  } catch (e) {
    return res.status(502).json({ error: 'No pude contactar con ElevenLabs' });
  }
}
