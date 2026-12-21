# Alfred

Asistente personal de voz tipo JARVIS. Le hablas, te responde con voz y vuelve a escucharte. Escucha grabando tu voz y transcribiéndola con ElevenLabs (Scribe), así que necesita `ELEVENLABS_API_KEY`.

## Puesta en marcha (desde el iPhone)

1. En Vercel: **Add New → Project** e importa este repositorio. No hay que tocar nada de la configuración.
2. En **Settings → Environment Variables** añade:
   - `ANTHROPIC_API_KEY`: tu clave de console.anthropic.com
   - `ALFRED_CLAVE`: una contraseña tuya, para que nadie más gaste tu clave
3. Haz **Redeploy** para que coja las variables.
4. Abre la web en **Safari**, pulsa Empezar y permite el micrófono. La primera vez te pedirá la `ALFRED_CLAVE`.
5. Compartir → **Añadir a pantalla de inicio** para tenerlo como app.

## Voz realista (ElevenLabs)

1. Crea cuenta en elevenlabs.io → Developers / API Keys → crea una clave.
2. En Vercel añade `ELEVENLABS_API_KEY` (Secret) y haz Redeploy.
3. Opcional: elige una voz en la Voice Library de ElevenLabs (filtra por español), copia su Voice ID y ponlo en `ELEVENLABS_VOICE_ID`.

Sin esa clave, Alfred usa la voz del iPhone.

## Abrirlo con «Oye Siri, Alfred»

App Atajos → Nuevo atajo → acción **Abrir URL** con la dirección de tu Alfred → nómbralo «Alfred».

## Notas

- iOS exige un toque (Empezar) cada vez que se abre antes de usar micro y voz. Después la conversación es continua.
- Toca el orbe para pausar o reanudar la escucha y para cortarle mientras habla.
- Para una voz mejor: Ajustes → Accesibilidad → Contenido leído → Voces → Español (España) → descarga «Jorge (mejorada)».
- Modelo por defecto: `claude-sonnet-5-5`. Se puede cambiar con la variable `ALFRED_MODELO`.

## Acciones por voz

Alfred puede abrir apps (WhatsApp, Instagram, TikTok, YouTube, Spotify, Gmail, Mapas, Calendario…), llamar a un número, preparar un WhatsApp, llevarte a un sitio en Mapas, abrir webs y ejecutar tus atajos de la app Atajos.

Atajos que entiende (créalos en la app Atajos con estos nombres exactos, usando «Entrada del atajo»):

- **Alfred Alarma**: crea una alarma a la hora recibida.
- **Alfred Temporizador**: inicia un temporizador de los minutos recibidos.
- **Alfred Recordatorio**: añade un recordatorio con el texto recibido.
- **Alfred Llamar**: busca el contacto por nombre y lo llama.

También puedes decirle «ejecuta el atajo X» con cualquier otro atajo tuyo.

## Correo (Gmail, solo lectura)

1. Activa la verificación en dos pasos en tu cuenta de Google.
2. Entra en myaccount.google.com/apppasswords, crea una contraseña de aplicación llamada «Alfred» y cópiala (16 letras).
3. En Vercel añade `GMAIL_USER` (tu email) y `GMAIL_APP_PASSWORD` (esa contraseña), las dos como Secret, y haz Redeploy.

Alfred puede buscar y leer correos de la bandeja de entrada. No borra, no envía y no marca nada como leído.

WhatsApp no tiene forma oficial de leer chats personales: Alfred solo puede abrir WhatsApp con un mensaje preparado.
