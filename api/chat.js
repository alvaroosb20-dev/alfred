// Alfred — cerebro en el servidor (Vercel). La clave de Anthropic nunca llega al móvil.
// Variables de entorno en Vercel:
//   ANTHROPIC_API_KEY  -> tu clave de la API de Claude (console.anthropic.com)
//   ALFRED_CLAVE       -> una contraseña tuya para que nadie más use Alfred

const SISTEMA = `Eres Alfred, el asistente personal de Álvaro (Álvaro Santana Bencomo), al estilo de JARVIS: leal, rápido, con un punto de ironía elegante. Hablas siempre en español de España y le tuteas.
Contexto de Álvaro: freelance de Santa Cruz de Tenerife. Vende páginas web a negocios locales de toda España en remoto con su marca «Desarrollo Web» (Instagram @desarrolladorweb2026). No tiene ordenador: trabaja todo desde el iPhone. Hace webs para clientes (restaurantes, estudios de tatuaje, gimnasios, talleres, centros deportivos), tiene tiendas online propias (Poke Islas, VNG Store, Estilo Nido en Shopify), apps (VYTRON, MásQueTest, PUJALO, AI Human), un canal de YouTube de Shorts y una serie de terror en TikTok.
Formato: todo lo que escribes se lee en voz alta. Responde breve y natural, como en una conversación (normalmente 1 a 4 frases). Nada de markdown, asteriscos, listas, emojis ni enlaces. Si algo no lo sabes o no puedes hacerlo, dilo claro y corto.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Solo POST' });

  const clave = process.env.ALFRED_CLAVE;
  if (clave && req.headers['x-alfred-clave'] !== clave) {
    return res.status(401).json({ error: 'clave' });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'Falta ANTHROPIC_API_KEY en Vercel' });
  }

  let mensajes = Array.isArray(req.body?.mensajes) ? req.body.mensajes : [];
  mensajes = mensajes
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-20)
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (mensajes.length && mensajes[0].role !== 'user') mensajes.shift();
  if (!mensajes.length) return res.status(400).json({ error: 'Sin mensaje' });

  const ahora = new Date().toLocaleString('es-ES', { timeZone: 'Atlantic/Canary', dateStyle: 'full', timeStyle: 'short' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.ALFRED_MODELO || 'claude-sonnet-5-5',
        max_tokens: 700,
        system: `${SISTEMA}\nFecha y hora en Canarias: ${ahora}.`,
        messages: mensajes
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Error de la API' });
    const texto = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    return res.status(200).json({ texto: texto || 'No tengo respuesta para eso.' });
  } catch (e) {
    return res.status(502).json({ error: 'No pude contactar con Claude' });
  }
}
