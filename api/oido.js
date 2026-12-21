// Alfred — oído suelto (se usa poco: normalmente el audio va directo a /api/chat).
import { transcribirAudio } from '../lib/oido.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' });
  const clave = process.env.ALFRED_CLAVE;
  if (clave && req.headers['x-alfred-clave'] !== clave) return res.status(401).json({ error: 'clave' });
  try { return res.status(200).json({ texto: await transcribirAudio(req.body?.audio, String(req.body?.tipo || 'audio/mp4')) }); }
  catch (e) { return res.status(502).json({ error: e.message }); }
}
