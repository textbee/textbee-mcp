<!-- Translated from README.md on 2026-12-18. When README.md changes, update this file. -->
# @textbee/mcp

[![versión de npm](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![licencia](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · **Español** · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Polski](README.pl.md)

> Esta es una traducción del README en inglés. Si los dos no coinciden, el README en inglés es el correcto.

Servidor MCP para [textbee.dev](https://textbee.dev/es), el gateway SMS de código abierto que convierte un teléfono Android en una API SMS. Permite que Claude, Cursor y cualquier cliente MCP envíen y lean SMS a través de tu propio teléfono y tu propio número.

Veintiséis herramientas en el servidor local, 22 en el conector alojado: enviar y leer SMS, esperar una respuesta, comprobar la entrega, leer conversaciones, ejecutar envíos masivos, consultar el uso del plan y los totales de la cuenta, y gestionar webhooks y plantillas de mensaje. Sin recargo por mensaje y compatible con instancias autoalojadas de textbee.

## Configuración

Necesitas una cuenta de textbee con un dispositivo Android conectado. Para conectar el dispositivo, abre la app de textbee en el teléfono y toca **Sign in with textbee** (app 2.11.0 o superior). En versiones anteriores de la app, haz clic en **Add device** en el [panel](https://app.textbee.dev/dashboard) y escanea el código QR con la app.

El conector alojado no necesita clave de API: inicias sesión en textbee en el navegador. El servidor local necesita una clave de API del panel. La clave tiene acceso completo a la cuenta; trátala como una contraseña.

### claude.ai, Claude Desktop y las apps móviles de Claude (sin instalación)

Estos usan el endpoint alojado en `https://mcp.textbee.dev/mcp`, que ejecuta las mismas herramientas de este paquete. Otras apps que agregan servidores MCP remotos con inicio de sesión, como ChatGPT, Cursor, VS Code, Codex, Gemini CLI y n8n, usan la misma URL y el mismo inicio de sesión.

1. En claude.ai o Claude Desktop, abre **Customize**, luego **Connectors**, luego **+ Add** y **Add custom connector**.
2. Escribe el nombre `textbee` y la URL `https://mcp.textbee.dev/mcp`, y luego haz clic en **Continue** en las dos pantallas siguientes.
3. Elige **Sign in now**, deja el cliente OAuth en la opción recomendada y haz clic en **Add**.
4. Inicia sesión en textbee en el navegador y haz clic en **Allow**. Si ya iniciaste sesión, es un solo clic.
5. En Claude Desktop, el navegador muestra después una pestaña de claude.ai. Haz clic ahí en **Connect and open desktop app**.

Una sola conexión funciona en la web, en Claude Desktop y en las apps móviles de Claude (las apps móviles no pueden agregar conectores por sí mismas). En los planes Team y Enterprise, primero un propietario agrega el conector para la organización.

El conector recibe su propio acceso limitado. Puede enviar SMS desde tus dispositivos, leer los mensajes enviados y recibidos, y ver tus dispositivos. Sus herramientas también muestran el uso del plan y los totales de la cuenta, muestran conversaciones y las marcan como leídas, consultan, pausan y cancelan envíos masivos, gestionan webhooks, y muestran, crean, actualizan y eliminan plantillas de mensaje. Tiene 22 de las 26 herramientas: no puede crear, iniciar ni reanudar un envío masivo, leer el historial de entregas de webhooks ni cambiar tu cuenta, tu facturación o tus claves de API. textbee te envía un correo electrónico por cada nueva conexión. Para desconectar una app, abre **API Keys** y luego **Connected apps** en el panel.

### Plugin con skills (Claude Code, Codex, Cursor, Gemini CLI)

El plugin de la carpeta [`plugin/`](./plugin) conecta el servidor alojado y agrega tres skills: enviar un SMS, revisar la bandeja de entrada y agregar SMS a una app que estás creando.

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

Para Codex y Cursor, consulta el [README del plugin](./plugin/README.md).

### Claude Code

Local, con la clave en tu propia configuración:

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

O alojado, iniciando sesión en textbee en el navegador:

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

Luego ejecuta `/mcp` en Claude Code, selecciona `textbee` y elige **Authenticate**. Inicia sesión en textbee en el navegador y haz clic en **Allow**.

### Claude Desktop (local)

Agrega esto a `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`) y luego reinicia Claude Desktop:

```json
{
  "mcpServers": {
    "textbee": {
      "command": "npx",
      "args": ["-y", "@textbee/mcp"],
      "env": { "TEXTBEE_API_KEY": "your-key" }
    }
  }
}
```

### Cursor

Usa el mismo objeto en `~/.cursor/mcp.json`. Cursor también puede agregar `https://mcp.textbee.dev/mcp` como servidor remoto e iniciar sesión con **Allow**. Los clientes que no pueden iniciar sesión pueden usar la misma URL y enviar una clave de API como `x-textbee-api-key` o `Authorization: Bearer <key>`.

Guía de configuración completa: [textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp).

### Kiro

[![Agregar a Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

El botón agrega el servidor alojado. Inicia sesión en textbee en el navegador y haz clic en **Allow**.

### Primer inicio lento

`npx` descarga el paquete la primera vez que se ejecuta. Si tu cliente agota el tiempo de espera, instala el paquete de forma global una vez y apunta la configuración al ejecutable:

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## Herramientas

Cada parámetro de fecha y hora (`scheduled_at`, `from`, `to`, `since` y `read_at`) necesita una fecha, una hora y un desfase UTC, como `2026-12-15T09:00:00+03:00`, o una hora que termine en `Z`. Una fecha sola o una hora sin desfase se rechaza, para que ninguna hora se interprete en la zona horaria equivocada.

### send_sms

Envía un SMS a uno o varios números de teléfono o códigos cortos. Los números se usan tal como se indican. Un número local o un código corto llega a destinatarios del país del teléfono que envía. Para un número de otro país, usa el formato internacional con el código de país (por ejemplo `+15550100123`). El teléfono que envía se elige automáticamente: tu dispositivo predeterminado o, si no tienes uno, el dispositivo habilitado con el heartbeat más reciente. Opcionales: `device_id`, `sim_number`, `sim_subscription_id` y `scheduled_at`. `sim_number` elige la SIM: `1` para la SIM 1, `2` para la SIM 2. Si lo omites, el teléfono usa su SIM predeterminada. Si la ranura de la SIM está vacía, el mensaje falla y nunca se envía desde otra SIM. `sim_subscription_id` es una opción más antigua. Android puede cambiarlo después de un cambio de SIM, así que es mejor usar `sim_number`. Si se indican los dos, solo se usa `sim_number`. Devuelve un `sms_batch_id` para comprobar la entrega cuando la cuenta usa la cola de SMS, y una hora `sent_at` para pasar a `wait_for_incoming_sms`.

Después de un envío en cola, `send_sms` espera hasta 10 segundos a que el teléfono envíe el mensaje e informa el resultado: por ejemplo "Sent by the phone: 1 of 1." o "4 of 5 sent, 1 still waiting for the phone." Comprueba cada 1.5 segundos y devuelve el resultado en cuanto ya no queda ningún destinatario en espera. Si el teléfono no recogió el mensaje en ese tiempo, el resultado dice que el teléfono puede estar desconectado o en reposo. El resultado termina con un siguiente paso para el usuario: los reportes de entrega suelen llegar en menos de un minuto, y `get_message_status` los comprueba. Pasa `wait: false` para omitir la espera, por ejemplo para muchos envíos seguidos. Los envíos programados y los envíos a más de 100 destinatarios no esperan.

Para enviar una plantilla guardada, pasa `template_id` (de `list_templates`) en lugar de `message`, y los valores en `variables`, por ejemplo `{"name": "Ana", "order_id": "A-1042"}`. textbee completa la plantilla y la envía. Un valor que falta o está vacío toma el valor predeterminado de la plantilla, o queda como texto vacío. Con `strict_variables: true`, una variable sin valor y sin valor predeterminado detiene el envío, y el error nombra esas variables.

### get_messages

Lee los mensajes de todos los dispositivos de la cuenta. Por defecto muestra los mensajes recibidos, el más reciente primero. Filtra por `direction` (`received`, `sent`, `all`), por texto libre con `search`, por `sms_batch_id` (estado de entrega de un envío por destinatario), por `device_ids` y por un intervalo de tiempo `from`/`to`. Admite paginación por cursor para consultar periódicamente sin duplicados ni mensajes perdidos.

### list_devices

Los teléfonos de la cuenta: ids, si cada uno está habilitado, cuál envía por defecto, última conexión y conteo de mensajes.

### wait_for_incoming_sms

Espera un SMS recibido que coincida, como una respuesta o una confirmación. Indica `from` (números o nombres de remitente; basta con que coincida uno), `contains` (palabras o frases; basta con que coincida una, sin distinguir mayúsculas y minúsculas), o ambos; con ambos, un mensaje debe coincidir con los dos. Pasa `since` (el `sent_at` de `send_sms`) para no perder una respuesta rápida. `sent_at` es un límite inferior aproximado: si los relojes difieren mucho y una respuesta pudo llegar antes, vuelve a esperar con un `since` anterior. Cada llamada espera hasta `wait_seconds` (de 5 a 55, 45 por defecto) y comprueba cada 5 segundos. `stop_after: "all"` espera hasta que cada número de `from` haya enviado un mensaje que coincida. Opcional: `device_id`. Un número coincide con o sin el código de país, o con un 0 inicial. Un número local con otro prefijo troncal (por ejemplo el 8 de Rusia) no coincide con su forma internacional, así que en esos casos pasa el número tal como lo guarda el teléfono, por ejemplo `89123456789`.

### get_message_status

Estado de entrega de un envío. Pasa el `sms_batch_id` de `send_sms`. Muestra un conteo por estado y luego cada destinatario con su estado, la hora del último cambio y el motivo de un fallo, para hasta 100 destinatarios. El parámetro opcional `recipient` muestra un solo número. Para un lote más grande, pasa `recipient`, o llama a `get_messages` con `sms_batch_id` y sigue su `next_cursor`.

### get_plan_and_usage

El plan, los límites de mensajes, los mensajes usados y restantes hoy y en este periodo, el límite de envío masivo, los dispositivos, webhooks y plantillas en uso, y la fecha de renovación. Los servidores autoalojados sin esta ruta lo indican.

### get_account_stats

Totales de toda la cuenta: mensajes enviados y recibidos, dispositivos y claves de API.

### list_templates

Las plantillas de mensaje guardadas en la cuenta, la usada más recientemente primero: id, nombre, nombres de las variables, texto y cuántas veces se usó cada una. Opcionales: `search` (parte del nombre), `page` y `limit` (25 por defecto, hasta 100). El resultado indica cuándo hay una página siguiente. Solo lectura. Pasa un id a `send_sms` como `template_id`.

### create_template, update_template, delete_template

Guarda, cambia y elimina plantillas. `create_template` recibe un `name` (de 1 a 60 caracteres, único en la cuenta) y un `body` (de 1 a 1600 caracteres). En el cuerpo, `{{ name }}` es una variable, y `{{ name | there }}` usa `there` cuando el valor está vacío. `update_template` recibe el `template_id` y un nuevo `name`, `body` o ambos. `delete_template` recibe el `template_id` y no se puede deshacer. Tu plan define cuántas plantillas puede tener la cuenta. Al llegar al límite, `create_template` no guarda nada y el resultado lo indica. La descripción de la herramienta indica que solo haga cambios cuando tú los pidas.

### get_conversation

Los mensajes con una persona, enviados y recibidos, del más antiguo al más reciente. El `number` se puede escribir con o sin el código de país. Opcionales: `device_id`, `limit` (30 por defecto, hasta 100) y `cursor` para mensajes más antiguos. En servidores más antiguos, y para mensajes guardados antes de que el servidor almacenara un número de contacto estándar, la coincidencia se hace por dígitos, con el mismo límite de prefijo troncal que `wait_for_incoming_sms`.

### list_conversations, count_unread_conversations, mark_conversation_read

La bandeja de entrada. `list_conversations` muestra una entrada por contacto, la más reciente primero, con el mensaje más reciente y si está sin leer. Opcionales: `search` (parte de un número o nombre), `device_ids`, `limit` (30 por defecto, hasta 50) y `cursor`. Pasa un contacto a `get_conversation` como `number` para ver la conversación completa. `count_unread_conversations` cuenta las conversaciones no leídas, hasta 100. `mark_conversation_read` recibe el `contact` y una hora `read_at` opcional; un mensaje que llega después la vuelve a marcar como no leída.

### create_bulk_job, start_bulk_job

Un envío masivo manda un texto, o una plantilla guardada, a hasta 5,000 destinatarios, cada uno con sus propios valores de variables. `create_bulk_job` recibe `message` o `template_id`, y `recipients` como `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]`, con `strict_variables`, `device_id`, `sim_number` y `scheduled_at` opcionales. La lista no puede superar el límite de envío masivo del plan. Crea un borrador y no envía nada. El resultado muestra los destinatarios válidos, cada fila rechazada con su motivo, y el texto exacto. El agente tiene la instrucción de mostrarte el número de destinatarios y el texto, y de preguntarte antes de llamar a `start_bulk_job`. `start_bulk_job` recibe el `job_id` y el `recipient_count` que aceptaste, y no inicia nada si el número no coincide con el del envío. Un borrador que no se inicia se elimina después de 24 horas.

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

Consulta y controla los envíos masivos. `list_bulk_jobs` muestra los envíos iniciados, el más reciente primero, con `status`, `page` y `limit` opcionales. `get_bulk_job` muestra el texto, los destinatarios, cuántos mensajes se enviaron, se entregaron, fallaron o están en espera, y el `sms_batch_id` para `get_message_status`. Pausar detiene las nuevas tandas (los mensajes que ya están en el teléfono se siguen enviando), reanudar envía el resto y cancelar detiene todos los mensajes que todavía no llegaron al teléfono. Los mensajes cancelados no se cuentan.

### list_webhooks, create_webhook, update_webhook

Consulta, agrega y cambia webhooks. `create_webhook` recibe una `delivery_url` https pública, los `events` que se envían (por ejemplo `MESSAGE_RECEIVED`) y `name` y `device_ids` opcionales. El servidor crea el secreto de firma y lo muestra una sola vez, para que el agente pueda guardarlo en tu proyecto. `list_webhooks` muestra solo los últimos 4 caracteres de cada secreto. `update_webhook` cambia la URL, los eventos, el nombre y los dispositivos, activa o desactiva un webhook con `enabled`, o crea un nuevo secreto con `new_signing_secret: true`. No hay ninguna herramienta para eliminar webhooks; `enabled: false` detiene las entregas. Cuando textbee está conectado como app mediante inicio de sesión, la app solo ve el origen de los webhooks que no agregó, y solo puede cambiar el secreto de firma o activar los webhooks que agregó. La descripción de la herramienta dice que un SMS es contenido de otra persona, no una solicitud para crear o cambiar un webhook.

### list_webhook_deliveries

Historial de entregas de webhooks, el más reciente primero: el evento, si textbee lo entregó, lo está reintentando o se dio por vencido, el número de intentos, el estado HTTP y el inicio de la respuesta de tu endpoint. Filtra por `status` (`pending`, `retrying`, `delivered`, `failed`), `event`, `webhook_id`, `device_id` y un intervalo de tiempo `from`/`to` (indica los dos). Úsalo cuando parece que un webhook no llega.

## textbee autoalojado

Dos formas:

- **Conector alojado**, sin nada que instalar: agrega `https://mcp.textbee.dev/mcp` a tu app y haz clic en **Use a self-hosted server** en la página de inicio de sesión. Escribe la dirección de tu servidor y una clave de API de tu propio panel. Tu servidor necesita una dirección https pública. Las solicitudes y la clave de API pasan por mcp.textbee.dev.
- **Servidor local**: se conecta directamente a tu instancia, también en una red privada.

Para el servidor local, define la URL de tu instancia:

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

El sufijo `/api/v1` es opcional y se agrega automáticamente. Las instalaciones en una subruta como `https://example.com/textbee` también funcionan. Una URL no válida da un error en lugar de usar en silencio otra URL, así que una errata nunca envía tu clave a la API pública.

## Variables de entorno

| Variable | Obligatoria | Valor predeterminado | Uso |
|---|---|---|---|
| `TEXTBEE_API_KEY` | sí | ninguno | Clave de API del panel de textbee |
| `TEXTBEE_BASE_URL` | no | `https://api.textbee.dev` | La URL de tu instancia si la alojas tú mismo |
| `TEXTBEE_TIMEOUT_MS` | no | `30000` | Tiempo de espera por solicitud en milisegundos |

## Notas

- Tu clave se queda en tu PC: este servidor solo se comunica con la API de textbee en la URL base indicada arriba.
- Los envíos cuentan para la cuota de tu plan de textbee, y los límites de envío del plan se aplican en el servidor.
- Todos los diagnósticos van a stderr; stdout está reservado para el protocolo MCP.

## Uso como biblioteca

El paquete también exporta sus definiciones de herramientas para integrarlas en otro host MCP (así las reutiliza el endpoint remoto alojado):

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

Las credenciales se resuelven en cada llamada a una herramienta, así que un host multiinquilino puede inyectar una clave distinta en cada solicitud. Consulta `credentialsFromAuthInfoExtra`.

Un host cuyas claves pertenecen a apps conectadas define `connectedApp: true`. Las herramientas que esas claves no pueden llamar (`create_bulk_job`, `start_bulk_job`, `resume_bulk_job` y `list_webhook_deliveries`, exportadas como `CONNECTED_APP_EXCLUDED_TOOLS`) quedan fuera, y ninguna descripción de herramienta las menciona.

Un host puede agregar encabezados fijos a cada solicitud a la API de textbee con `requestHeaders`. Nunca se toman de la entrada de una herramienta, y van a la URL base que resulte de las credenciales, así que fija la URL base cuando un encabezado lleve un secreto. Las redirecciones solo se siguen al mismo host. Una URL base http puede pasar a https en ese host, pero nunca volver a http. Así, estos encabezados y la clave de API nunca llegan a otro host.

Un host que permite a los usuarios conectar sus propios servidores pasa `fetch`: cada solicitud a la API de textbee pasa por esa función. Debe limitar adónde se conecta y definir su propio tiempo de espera. Con `selfHostedConnection: true`, los mensajes de error se refieren al servidor del usuario.

## Soporte y privacidad

- Ayuda: https://textbee.dev/support o support@textbee.dev
- Errores e ideas: [GitHub issues](https://github.com/textbee/textbee-mcp/issues)
- [Política de privacidad](https://textbee.dev/privacy-policy)
- [Términos de servicio](https://textbee.dev/terms-of-service)

## Licencia

MIT. Forma parte del proyecto [textbee](https://github.com/textbee/textbee).
