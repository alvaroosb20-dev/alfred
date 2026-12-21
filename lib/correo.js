// Alfred — lectura del correo de Gmail por IMAP (solo lectura, no marca nada como leído).
// Variables en Vercel: GMAIL_USER (tu email) y GMAIL_APP_PASSWORD (contraseña de aplicación de Google).
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

export const correoActivo = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

async function conIMAP(fn) {
  const client = new ImapFlow({
    host: 'imap.gmail.com', port: 993, secure: true, logger: false,
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
    auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '') }
  });
  await client.connect();
  const lock = await client.getMailboxLock('INBOX', { readOnly: true });
  try { return await fn(client); } finally { lock.release(); await client.logout().catch(() => {}); }
}

const quien = a => (a && a[0]) ? (a[0].name ? `${a[0].name} <${a[0].address}>` : a[0].address) : '';

export async function buscarCorreos({ sin_leer, dias, de, texto, max } = {}) {
  return conIMAP(async client => {
    const q = {};
    if (sin_leer) q.seen = false;
    q.since = new Date(Date.now() - Math.min(Math.max(Number(dias) || 3, 1), 60) * 864e5);
    if (de) q.from = String(de);
    if (texto) q.body = String(texto);
    const uids = (await client.search(q, { uid: true })) || [];
    const elegidos = uids.slice(-Math.min(Math.max(Number(max) || 8, 1), 15));
    const out = [];
    if (!elegidos.length) return out;
    for await (const m of client.fetch(elegidos, { uid: true, envelope: true, flags: true }, { uid: true })) {
      out.push({
        id: m.uid,
        de: quien(m.envelope?.from),
        asunto: m.envelope?.subject || '(sin asunto)',
        fecha: m.envelope?.date ? new Date(m.envelope.date).toLocaleString('es-ES', { timeZone: 'Atlantic/Canary' }) : '',
        leido: m.flags ? m.flags.has('\\Seen') : null
      });
    }
    return out.reverse();
  });
}

export async function leerCorreo({ id }) {
  return conIMAP(async client => {
    const m = await client.fetchOne(String(id), { uid: true, source: true, envelope: true }, { uid: true });
    if (!m || !m.source) return { error: 'No encontré ese correo' };
    const p = await simpleParser(m.source);
    const cuerpo = (p.text || '').replace(/\n{3,}/g, '\n\n').trim();
    return {
      de: quien(m.envelope?.from),
      asunto: p.subject || '',
      fecha: p.date ? p.date.toLocaleString('es-ES', { timeZone: 'Atlantic/Canary' }) : '',
      texto: cuerpo.length > 3000 ? cuerpo.slice(0, 3000) + '…' : cuerpo,
      adjuntos: (p.attachments || []).map(a => a.filename).filter(Boolean)
    };
  });
}
