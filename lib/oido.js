// Transcribe audio con ElevenLabs (Scribe). Devuelve el texto o lanza un error con mensaje.
export async function transcribirAudio(b64, tipo = 'audio/mp4') {
  if (!process.env.ELEVENLABS_API_KEY) throw new Error('Falta ELEVENLABS_API_KEY en Vercel');
  const bytes = Buffer.from(String(b64 || ''), 'base64');
  if (bytes.length < 1500) return '';
  const ext = tipo.includes('webm') ? 'webm' : tipo.includes('ogg') ? 'ogg' : tipo.includes('wav') ? 'wav' : 'mp4';
  const form = new FormData();
  form.append('model_id', process.env.ELEVENLABS_STT_MODELO || 'scribe_v1');
  form.append('language_code', 'spa');
  form.append('tag_audio_events', 'false');
  form.append('file', new Blob([bytes], { type: tipo }), `voz.${ext}`);
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }, body: form
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(String(d?.detail?.message || d?.detail || 'Error al transcribir'));
  return String(d.text || '').trim();
}
