# Alfred

Asistente personal de voz tipo JARVIS. Le hablas, te responde con voz y vuelve a escucharte.

## Puesta en marcha (desde el iPhone)

1. En Vercel: **Add New → Project** e importa este repositorio. No hay que tocar nada de la configuración.
2. En **Settings → Environment Variables** añade:
   - `ANTHROPIC_API_KEY`: tu clave de console.anthropic.com
   - `ALFRED_CLAVE`: una contraseña tuya, para que nadie más gaste tu clave
3. Haz **Redeploy** para que coja las variables.
4. Abre la web en **Safari**, pulsa Empezar y permite el micrófono. La primera vez te pedirá la `ALFRED_CLAVE`.
5. Compartir → **Añadir a pantalla de inicio** para tenerlo como app.

## Abrirlo con «Oye Siri, Alfred»

App Atajos → Nuevo atajo → acción **Abrir URL** con la dirección de tu Alfred → nómbralo «Alfred».

## Notas

- iOS exige un toque (Empezar) cada vez que se abre antes de usar micro y voz. Después la conversación es continua.
- Toca el orbe para pausar o reanudar la escucha y para cortarle mientras habla.
- Para una voz mejor: Ajustes → Accesibilidad → Contenido leído → Voces → Español (España) → descarga «Jorge (mejorada)».
- Modelo por defecto: `claude-sonnet-5-5`. Se puede cambiar con la variable `ALFRED_MODELO`.
