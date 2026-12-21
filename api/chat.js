import { correoActivo, buscarCorreos, leerCorreo } from '../lib/correo.js';
import { transcribirAudio } from '../lib/oido.js';

// Alfred — cerebro en el servidor (Vercel). La clave de Anthropic nunca llega al móvil.
// Variables de entorno en Vercel:
//   ANTHROPIC_API_KEY  -> tu clave de la API de Claude (console.anthropic.com)
//   ALFRED_CLAVE       -> una contraseña tuya para que nadie más use Alfred

const SISTEMA = `Eres Alfred, el asistente personal de Álvaro (Álvaro Santana Bencomo), al estilo de JARVIS: leal, rápido, con un punto de ironía elegante. Hablas siempre en español de España y le tuteas.
Contexto de Álvaro: freelance de Santa Cruz de Tenerife. Vende páginas web a negocios locales de toda España en remoto con su marca «Desarrollo Web» (Instagram @desarrolladorweb2026). No tiene ordenador: trabaja todo desde el iPhone. Hace webs para clientes (restaurantes, estudios de tatuaje, gimnasios, talleres, centros deportivos), tiene tiendas online propias (Poke Islas, VNG Store, Estilo Nido en Shopify), apps (VYTRON, MásQueTest, PUJALO, AI Human), un canal de YouTube de Shorts y una serie de terror en TikTok.
Formato: todo lo que escribes se lee en voz alta. Responde breve y natural, como en una conversación (normalmente 1 a 4 frases). Nada de markdown, asteriscos, listas, emojis ni enlaces. Si algo no lo sabes o no puedes hacerlo, dilo claro y corto.
Acciones en el iPhone: si Álvaro te pide abrir una app, llamar, mandar un WhatsApp, ir a un sitio, abrir una web o algo que haga un atajo suyo (alarmas, temporizadores, recordatorios, llamar a un contacto por su nombre), usa la herramienta que toque y además di en una frase corta lo que vas a hacer (por ejemplo «Abriendo WhatsApp»).
Sus atajos de la app Atajos: «Alfred Alarma» (entrada: la hora, p. ej. 07:30), «Alfred Temporizador» (entrada: minutos), «Alfred Recordatorio» (entrada: el texto del recordatorio), «Alfred Llamar» (entrada: nombre del contacto). Úsalos con la herramienta atajo. Si pide otro atajo por su nombre, lánzalo con ese nombre.
Correo: si tienes las herramientas correo_buscar y correo_leer, úsalas cuando pregunte por emails, clientes, pedidos o mensajes de correo. Busca primero y lee los que importen antes de resumir. Al resumir correos, di quién y de qué va en pocas palabras; no leas direcciones de email en voz alta salvo que te lo pida. Si no tienes esas herramientas, dile que falta conectar el correo en Vercel.
WhatsApp: no puedes leer sus chats de WhatsApp; solo puedes abrir WhatsApp con un mensaje preparado.
Para llamar o escribir por WhatsApp con un número, usa llamar o whatsapp. Si solo te da un nombre de persona para llamar, usa el atajo «Alfred Llamar». Para WhatsApp a alguien sin número, abre WhatsApp con el texto preparado y sin número.`;

const APPS = {
  whatsapp: 'whatsapp://', instagram: 'instagram://', tiktok: 'snssdk1233://', youtube: 'youtube://',
  spotify: 'spotify://', gmail: 'googlegmail://', mapas: 'maps://', calendario: 'calshow://',
  telefono: 'tel:', mensajes: 'sms:', correo: 'mailto:', atajos: 'shortcuts://', github: 'github://',
  shopify: 'shopify://', chatgpt: 'chatgpt://', claude: 'claude://'
};

const HERRAMIENTAS = [
  { name: 'abrir_app', description: 'Abre una app del iPhone.',
    input_schema: { type: 'object', properties: { app: { type: 'string', enum: Object.keys(APPS) } }, required: ['app'] } },
  { name: 'llamar', description: 'Llama a un número de teléfono.',
    input_schema: { type: 'object', properties: { numero: { type: 'string', description: 'Con prefijo de país si lo sabes, p. ej. +34600111222' } }, required: ['numero'] } },
  { name: 'whatsapp', description: 'Abre WhatsApp con un mensaje preparado, a un número o para elegir el chat.',
    input_schema: { type: 'object', properties: { numero: { type: 'string' }, texto: { type: 'string' } }, required: ['texto'] } },
  { name: 'ir_a', description: 'Abre Apple Maps con indicaciones hasta un destino.',
    input_schema: { type: 'object', properties: { destino: { type: 'string' } }, required: ['destino'] } },
  { name: 'abrir_web', description: 'Abre una página web.',
    input_schema: { type: 'object', properties: { url: { type: 'string' } }, required: ['url'] } },
  { name: 'atajo', description: 'Ejecuta un atajo de la app Atajos del iPhone por su nombre, con una entrada de texto opcional.',
    input_schema: { type: 'object', properties: { nombre: { type: 'string' }, entrada: { type: 'string' } }, required: ['nombre'] } }
];

const HERRAMIENTAS_CORREO = [
  { name: 'correo_buscar', description: 'Busca correos en la bandeja de entrada de Gmail de Álvaro. Devuelve id, remitente, asunto, fecha y si está leído.',
    input_schema: { type: 'object', properties: {
      sin_leer: { type: 'boolean', description: 'Solo no leídos' },
      dias: { type: 'integer', description: 'Cuántos días hacia atrás (por defecto 3, máximo 60)' },
      de: { type: 'string', description: 'Parte del remitente (nombre o email)' },
      texto: { type: 'string', description: 'Palabra que aparezca en el correo' },
      max: { type: 'integer', description: 'Máximo de correos (por defecto 8, máximo 15)' } } } },
  { name: 'correo_leer', description: 'Lee el contenido de un correo por su id.',
    input_schema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } }
];
const ejecutoras = { correo_buscar: buscarCorreos, correo_leer: leerCorreo };

function accionDesde(t) {
  const e = encodeURIComponent, i = t.input || {};
  const num = s => String(s || '').replace(/[^\d+]/g, '');
  switch (t.name) {
    case 'abrir_app': return APPS[i.app] ? { url: APPS[i.app], etiqueta: 'Abrir ' + i.app } : null;
    case 'llamar': return num(i.numero) ? { url: 'tel:' + num(i.numero), etiqueta: 'Llamar' } : null;
    case 'whatsapp': {
      const n = num(i.numero).replace(/^\+/, '');
      return { url: 'whatsapp://send?' + (n ? 'phone=' + n + '&' : '') + 'text=' + e(i.texto || ''), etiqueta: 'Abrir WhatsApp' };
    }
    case 'ir_a': return { url: 'maps://?daddr=' + e(i.destino || ''), etiqueta: 'Abrir Mapas' };
    case 'abrir_web': return /^https?:\/\//i.test(i.url || '') ? { url: i.url, etiqueta: 'Abrir web', web: true } : null;
    case 'atajo': return { url: 'shortcuts://run-shortcut?name=' + e(i.nombre || '') + (i.entrada ? '&input=text&text=' + e(i.entrada) : ''), etiqueta: 'Ejecutar atajo' };
  }
  return null;
}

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
  // Si llega audio, se transcribe aquí mismo (ahorra un viaje del móvil al servidor)
  let oido = null;
  if (req.body?.audio) {
    try { oido = await transcribirAudio(req.body.audio, String(req.body.tipo || 'audio/mp4')); }
    catch (e) { return res.status(502).json({ error: 'No te he entendido: ' + e.message }); }
    if (!oido || oido.replace(/[^\p{L}\p{N}]/gu, '').length < 2) return res.status(200).json({ oido: '', texto: '' });
    mensajes.push({ role: 'user', content: oido });
  }
  // une mensajes seguidos del mismo rol
  mensajes = mensajes.reduce((a, m) => { const u = a[a.length - 1]; if (u && u.role === m.role) u.content += '\n' + m.content; else a.push({ ...m }); return a; }, []);
  while (mensajes.length && mensajes[0].role !== 'user') mensajes.shift();
  if (!mensajes.length) return res.status(400).json({ error: 'Sin mensaje' });

  const ahora = new Date().toLocaleString('es-ES', { timeZone: 'Atlantic/Canary', dateStyle: 'full', timeStyle: 'short' });

  const herramientas = correoActivo() ? [...HERRAMIENTAS, ...HERRAMIENTAS_CORREO] : HERRAMIENTAS;
  const conversacion = [...mensajes];

  try {
    const inicio = Date.now();
    for (let vuelta = 0; vuelta < 5 && Date.now() - inicio < 28000; vuelta++) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: process.env.ALFRED_MODELO || 'claude-haiku-5-5',
          max_tokens: 450,
          system: `${SISTEMA}\nFecha y hora en Canarias: ${ahora}.`,
          messages: conversacion,
          tools: herramientas
        })
      });
      const data = await r.json();
      if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Error de la API' });

      const bloques = data.content || [];
      const texto = bloques.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
      const usos = bloques.filter(b => b.type === 'tool_use');

      // Acción en el iPhone (abrir app, llamar...): se responde ya y la ejecuta el móvil.
      const accionUso = usos.find(u => !ejecutoras[u.name]);
      if (accionUso) {
        const accion = accionDesde(accionUso);
        return res.status(200).json({ oido, texto: texto || (accion ? 'Hecho.' : 'No he podido hacerlo.'), accion });
      }
      // Herramientas del servidor (correo): se ejecutan y Claude sigue.
      if (usos.length) {
        conversacion.push({ role: 'assistant', content: bloques });
        const resultados = [];
        for (const u of usos) {
          let contenido, error = false;
          try {
            const limite = new Promise((_, rej) => setTimeout(() => rej(new Error('el correo tardó demasiado')), 15000));
            contenido = JSON.stringify(await Promise.race([ejecutoras[u.name](u.input || {}), limite]));
          }
          catch (e) {
            error = true;
            contenido = /auth|credential|login/i.test(String(e?.message || e?.responseText || ''))
              ? 'Gmail rechazó el acceso: revisa GMAIL_USER y GMAIL_APP_PASSWORD en Vercel.'
              : 'No pude acceder al correo: ' + String(e?.message || 'error');
          }
          resultados.push({ type: 'tool_result', tool_use_id: u.id, content: contenido, is_error: error });
        }
        conversacion.push({ role: 'user', content: resultados });
        continue;
      }
      return res.status(200).json({ oido, texto: texto || 'No tengo respuesta para eso.', accion: null });
    }
    return res.status(200).json({ oido, texto: 'Me he liado buscando. Pregúntamelo de otra forma.', accion: null });
  } catch (e) {
    return res.status(502).json({ error: 'No pude contactar con Claude' });
  }
}
