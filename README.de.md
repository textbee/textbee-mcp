<!-- Translated from README.md on 2026-12-18. When README.md changes, update this file. -->
# @textbee/mcp

[![npm-Version](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![Lizenz](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · **Deutsch** · [Polski](README.pl.md)

> Dies ist eine Übersetzung der englischen README. Wenn die beiden Fassungen voneinander abweichen, gilt die englische README.

MCP-Server für [textbee.dev](https://textbee.dev/de), das Open-Source-SMS-Gateway, das ein Android-Smartphone in eine SMS-API verwandelt. Damit können Claude, Cursor und jeder MCP-Client SMS über Ihr eigenes Smartphone und Ihre eigene Nummer senden und lesen.

Der lokale Server hat 26 Tools, der gehostete Connector 22: SMS senden und lesen, auf eine Antwort warten, die Zustellung prüfen, Konversationen lesen, Massenversand-Jobs ausführen, Tarifnutzung und Kontosummen ansehen sowie Webhooks und Nachrichtenvorlagen verwalten. Kein Aufschlag pro Nachricht. Funktioniert auch mit selbst gehosteten textbee-Instanzen.

## Einrichtung

Sie brauchen ein textbee-Konto mit einem verknüpften Android-Gerät. Um das Gerät zu verknüpfen, öffnen Sie die textbee-App auf dem Smartphone und tippen Sie auf **Sign in with textbee** (App 2.11.0 oder neuer). Bei älteren App-Versionen klicken Sie im [Dashboard](https://app.textbee.dev/dashboard) auf **Add device** und scannen den QR-Code mit der App.

Der gehostete Connector braucht keinen API-Schlüssel: Sie melden sich im Browser bei textbee an. Der lokale Server braucht einen API-Schlüssel aus dem Dashboard. Der Schlüssel hat vollen Zugriff auf das Konto. Behandeln Sie ihn wie ein Passwort.

### claude.ai, Claude Desktop und die mobilen Claude-Apps (ohne Installation)

Diese nutzen den gehosteten Endpunkt unter `https://mcp.textbee.dev/mcp`, der dieselben Tools aus diesem Paket ausführt. Andere Apps, die Remote-MCP-Server mit Anmeldung unterstützen, etwa ChatGPT, Cursor, VS Code, Codex, Gemini CLI und n8n, nutzen dieselbe URL und dieselbe Anmeldung.

1. Öffnen Sie in claude.ai oder Claude Desktop **Customize**, dann **Connectors**, dann **+ Add** und **Add custom connector**.
2. Geben Sie den Namen `textbee` und die URL `https://mcp.textbee.dev/mcp` ein und klicken Sie dann zweimal auf **Continue**.
3. Wählen Sie **Sign in now**, lassen Sie den OAuth-Client auf der empfohlenen Option und klicken Sie auf **Add**.
4. Melden Sie sich im Browser bei textbee an und klicken Sie auf **Allow**. Wenn Sie bereits angemeldet sind, genügt ein Klick.
5. In Claude Desktop zeigt der Browser danach einen claude.ai-Tab. Klicken Sie dort auf **Connect and open desktop app**.

Eine Verbindung funktioniert im Web, in Claude Desktop und in den mobilen Claude-Apps (die mobilen Apps können selbst keine Connectors hinzufügen). In den Tarifen Team und Enterprise fügt zuerst ein Owner den Connector für die Organisation hinzu.

Der Connector erhält einen eigenen, begrenzten Zugriff. Er kann SMS von Ihren Geräten senden, gesendete und empfangene Nachrichten lesen und Ihre Geräte sehen. Seine Tools zeigen außerdem Tarifnutzung und Kontosummen, listen Konversationen auf und markieren sie als gelesen, verfolgen Massenversand-Jobs, pausieren sie oder brechen sie ab, verwalten Webhooks und listen, erstellen, ändern und löschen Nachrichtenvorlagen. Er hat 22 der 26 Tools: Er kann keinen Massenversand-Job erstellen, starten oder fortsetzen, keinen Verlauf der Webhook-Zustellung lesen und weder Ihr Konto noch die Abrechnung noch API-Schlüssel ändern. textbee sendet Ihnen für jede neue Verbindung eine E-Mail. Um eine App zu trennen, öffnen Sie im Dashboard **API Keys** und dann **Connected apps**.

### Plugin mit Skills (Claude Code, Codex, Cursor, Gemini CLI)

Das Plugin in [`plugin/`](./plugin) verbindet den gehosteten Server und fügt drei Skills hinzu: eine SMS senden, den Posteingang abarbeiten und SMS in eine App einbauen, die Sie gerade entwickeln.

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

Für Codex und Cursor siehe die [Plugin-README](./plugin/README.md).

### Claude Code

Lokal, mit dem Schlüssel in Ihrer eigenen Konfiguration:

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

Oder gehostet, mit Anmeldung bei textbee im Browser:

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

Führen Sie dann in Claude Code `/mcp` aus, wählen Sie `textbee` und dann **Authenticate**. Melden Sie sich im Browser bei textbee an und klicken Sie auf **Allow**.

### Claude Desktop (lokal)

Fügen Sie Folgendes zu `claude_desktop_config.json` hinzu (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`) und starten Sie Claude Desktop dann neu:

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

Dasselbe Objekt in `~/.cursor/mcp.json`. Cursor kann `https://mcp.textbee.dev/mcp` auch als Remote-Server hinzufügen und sich mit **Allow** anmelden. Clients, die sich nicht anmelden können, nutzen dieselbe URL und senden einen API-Schlüssel als `x-textbee-api-key` oder `Authorization: Bearer <key>`.

Vollständige Anleitung zur Einrichtung: [textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp).

### Kiro

[![Add to Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

Der Button fügt den gehosteten Server hinzu. Melden Sie sich im Browser bei textbee an und klicken Sie auf **Allow**.

### Langsamer erster Start

`npx` lädt das Paket beim ersten Start herunter. Wenn Ihr Client beim Warten in ein Timeout läuft, installieren Sie das Paket einmal global und lassen Sie die Konfiguration auf die ausführbare Datei zeigen:

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## Tools

Jede Zeitangabe (`scheduled_at`, `from`, `to`, `since` und `read_at`) braucht ein Datum, eine Uhrzeit und einen UTC-Offset, etwa `2026-12-15T09:00:00+03:00`, oder eine Uhrzeit mit `Z` am Ende. Ein Datum allein oder eine Uhrzeit ohne Offset wird abgelehnt, damit keine Zeit in der falschen Zeitzone interpretiert wird.

### send_sms

Sendet eine SMS an eine oder mehrere Telefonnummern oder Short Codes. Empfängernummern werden unverändert übernommen. Eine lokale Nummer oder ein Short Code erreicht Empfänger im Land des sendenden Smartphones. Für eine Nummer in einem anderen Land verwenden Sie das internationale Format mit Ländervorwahl (zum Beispiel `+15550100123`). Das sendende Smartphone wird automatisch gewählt: Ihr Standardgerät, sonst das aktivierte Gerät mit dem jüngsten Heartbeat. Optional sind `device_id`, `sim_number`, `sim_subscription_id` und `scheduled_at`. `sim_number` wählt die SIM: `1` für SIM 1, `2` für SIM 2. Ohne diesen Wert nutzt das Smartphone seine Standard-SIM. Wenn der SIM-Steckplatz leer ist, schlägt die Nachricht fehl und wird nie über eine andere SIM gesendet. `sim_subscription_id` ist eine ältere Option. Android kann sie nach einem SIM-Wechsel ändern, verwenden Sie daher lieber `sim_number`. Wenn beide angegeben sind, gilt nur `sim_number`. Gibt eine `sms_batch_id` für Zustellprüfungen zurück, wenn das Konto die SMS-Warteschlange nutzt, und eine `sent_at`-Zeit, die Sie an `wait_for_incoming_sms` übergeben.

Nach einem Versand über die Warteschlange wartet `send_sms` bis zu 10 Sekunden darauf, dass das Smartphone die Nachricht sendet, und meldet das Ergebnis: zum Beispiel „Sent by the phone: 1 of 1.“ oder „4 of 5 sent, 1 still waiting for the phone.“ Es prüft alle 1,5 Sekunden und kehrt zurück, sobald kein Empfänger mehr wartet. Wenn das Smartphone die Nachricht in dieser Zeit nicht abgeholt hat, weist das Ergebnis darauf hin, dass das Smartphone möglicherweise offline ist oder schläft. Das Ergebnis endet mit einem nächsten Schritt für den Nutzer: Zustellberichte kommen meist innerhalb einer Minute, und `get_message_status` prüft sie. Übergeben Sie `wait: false`, um das Warten zu überspringen, zum Beispiel wenn Sie viele Nachrichten hintereinander senden. Bei geplantem Versand und bei Versand an mehr als 100 Empfänger wartet das Tool nicht.

Um eine gespeicherte Vorlage zu senden, übergeben Sie `template_id` (aus `list_templates`) anstelle von `message` und die Werte in `variables`, zum Beispiel `{"name": "Ana", "order_id": "A-1042"}`. textbee füllt die Vorlage aus und sendet sie. Ein fehlender oder leerer Wert wird durch den Standardwert der Vorlage ersetzt oder bleibt leer. Mit `strict_variables: true` stoppt eine Variable ohne Wert und ohne Standardwert stattdessen den Versand, und der Fehler nennt die Variablen.

### get_messages

Liest Nachrichten von allen Geräten des Kontos. Standardmäßig liefert es empfangene Nachrichten, die neuesten zuerst. Filtern Sie nach `direction` (`received`, `sent`, `all`), `search` (Freitextsuche), `sms_batch_id` (Zustellstatus eines Versands pro Empfänger), `device_ids` und einem Zeitfenster `from`/`to`. Unterstützt Cursor-Paginierung für regelmäßiges Abfragen ohne Duplikate oder Lücken.

### list_devices

Die Smartphones des Kontos: IDs, Aktivierungsstatus, welches standardmäßig sendet, letzte Meldung und Nachrichtenzahlen.

### wait_for_incoming_sms

Wartet auf eine passende empfangene SMS, etwa eine Antwort oder eine Bestätigung. Geben Sie `from` an (Nummern oder Absendernamen, eine Übereinstimmung genügt), `contains` (Wörter oder Wendungen, eine Übereinstimmung genügt, Groß- und Kleinschreibung spielt keine Rolle) oder beides. Wenn Sie beides angeben, muss eine Nachricht beide Bedingungen erfüllen. Übergeben Sie `since` (das `sent_at` aus `send_sms`), damit eine schnelle Antwort nicht verloren geht. `sent_at` ist nur eine ungefähre Untergrenze: Wenn die Uhren stark abweichen und eine Antwort davor gekommen sein kann, warten Sie erneut mit einem früheren `since`. Jeder Aufruf wartet bis zu `wait_seconds` (5 bis 55, Standard 45) und prüft alle 5 Sekunden. `stop_after: "all"` wartet, bis jede Nummer in `from` eine passende Nachricht gesendet hat. Optional ist `device_id`. Eine Nummer passt mit oder ohne Ländervorwahl oder führende 0. Eine lokale Nummer mit einem anderen Präfix für Inlandsgespräche (zum Beispiel die 8 in Russland) passt nicht zu ihrer internationalen Form. Übergeben Sie in diesem Fall die Nummer so, wie das Smartphone sie speichert, zum Beispiel `89123456789`.

### get_message_status

Zustellstatus eines Versands. Übergeben Sie die `sms_batch_id` aus `send_sms`. Zeigt eine Anzahl pro Status, dann jeden Empfänger mit seinem Status, der Zeit der letzten Änderung und dem Grund für einen Fehler, für bis zu 100 Empfänger. Mit dem optionalen `recipient` sehen Sie eine einzelne Nummer. Für einen größeren Versand übergeben Sie `recipient` oder rufen `get_messages` mit `sms_batch_id` auf und folgen dessen `next_cursor`.

### get_plan_and_usage

Der Tarif, die Nachrichtenlimits, die heute und in diesem Zeitraum genutzten und verbleibenden Nachrichten, das Limit für den Massenversand, die genutzten Geräte, Webhooks und Vorlagen sowie das Verlängerungsdatum. Selbst gehostete Server ohne diese Route melden das.

### get_account_stats

Summen des ganzen Kontos: gesendete und empfangene Nachrichten, Geräte und API-Schlüssel.

### list_templates

Die gespeicherten Nachrichtenvorlagen des Kontos, die zuletzt genutzten zuerst: ID, Name, Variablennamen, Text und wie oft jede genutzt wurde. Optional sind `search` (Teil des Namens), `page` und `limit` (Standard 25, bis zu 100). Das Ergebnis zeigt an, ob es eine weitere Seite gibt. Nur lesend. Übergeben Sie eine ID als `template_id` an `send_sms`.

### create_template, update_template, delete_template

Vorlagen speichern, ändern und löschen. `create_template` nimmt einen `name` (1 bis 60 Zeichen, eindeutig im Konto) und einen `body` (1 bis 1.600 Zeichen). Im Text ist `{{ name }}` eine Variable, und `{{ name | there }}` nutzt `there`, wenn der Wert leer ist. `update_template` nimmt die `template_id` und einen neuen `name`, `body` oder beides. `delete_template` nimmt die `template_id` und kann nicht rückgängig gemacht werden. Ihr Tarif legt fest, wie viele Vorlagen das Konto haben kann. Am Limit speichert `create_template` nichts, und das Ergebnis sagt das. Die Tool-Beschreibung weist an, Änderungen nur auf Ihren Wunsch vorzunehmen.

### get_conversation

Die Nachrichten mit einer Person, gesendet und empfangen, die ältesten zuerst. Die `number` kann mit oder ohne Ländervorwahl geschrieben werden. Optional sind `device_id`, `limit` (Standard 30, bis zu 100) und `cursor` für ältere Nachrichten. Ältere Server und Nachrichten, die gespeichert wurden, bevor der Server eine einheitliche Kontaktnummer führte, werden über die Ziffern abgeglichen, mit derselben Einschränkung beim Präfix für Inlandsgespräche wie bei `wait_for_incoming_sms`.

### list_conversations, count_unread_conversations, mark_conversation_read

Der Posteingang. `list_conversations` zeigt einen Eintrag pro Kontakt, die neuesten zuerst, mit der neuesten Nachricht und dem Hinweis, ob sie ungelesen ist. Optional sind `search` (Teil einer Nummer oder eines Namens), `device_ids`, `limit` (Standard 30, bis zu 50) und `cursor`. Übergeben Sie einen Kontakt als `number` an `get_conversation`, um den ganzen Verlauf zu sehen. `count_unread_conversations` zählt ungelesene Konversationen, bis zu 100. `mark_conversation_read` nimmt den `contact` und eine optionale `read_at`-Zeit. Eine später eingehende Nachricht macht die Konversation wieder ungelesen.

### create_bulk_job, start_bulk_job

Ein Massenversand-Job sendet einen Text oder eine gespeicherte Vorlage an bis zu 5.000 Empfänger, jeden mit eigenen Variablenwerten. `create_bulk_job` nimmt `message` oder `template_id` und `recipients` als `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]`, optional mit `strict_variables`, `device_id`, `sim_number` und `scheduled_at`. Das Limit für den Massenversand im Tarif begrenzt die Liste. `create_bulk_job` erstellt einen Entwurf und sendet nichts. Das Ergebnis zeigt die gültigen Empfänger, jede abgelehnte Zeile mit dem Grund und den genauen Text. Der Agent wird angewiesen, Ihnen die Zahl der Empfänger und den Text zu zeigen und nachzufragen, bevor er `start_bulk_job` aufruft. `start_bulk_job` nimmt die `job_id` und den `recipient_count`, dem Sie zugestimmt haben, und startet nichts, wenn die Zahl nicht zum Job passt. Ein nicht gestarteter Entwurf wird nach 24 Stunden gelöscht.

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

Massenversand-Jobs verfolgen und steuern. `list_bulk_jobs` zeigt gestartete Jobs, die neuesten zuerst, optional mit `status`, `page` und `limit`. `get_bulk_job` zeigt den Text, die Empfänger, wie viele Nachrichten gesendet, zugestellt, fehlgeschlagen oder wartend sind, und die `sms_batch_id` für `get_message_status`. Pausieren stoppt neue Wellen (Nachrichten, die schon auf dem Smartphone sind, werden trotzdem gesendet), Fortsetzen sendet den Rest, und Abbrechen stoppt jede Nachricht, die das Smartphone noch nicht hat. Abgebrochene Nachrichten werden nicht gezählt.

### list_webhooks, create_webhook, update_webhook

Webhooks ansehen, hinzufügen und ändern. `create_webhook` nimmt eine öffentliche https-`delivery_url`, die zu sendenden `events` (zum Beispiel `MESSAGE_RECEIVED`) und optional `name` und `device_ids`. Der Server erzeugt das Signatur-Secret und zeigt es einmal an, damit der Agent es in Ihrem Projekt speichern kann. `list_webhooks` zeigt nur die letzten 4 Zeichen jedes Secrets. `update_webhook` ändert die URL, die Ereignisse, den Namen und die Geräte, schaltet einen Webhook mit `enabled` ein oder aus oder erzeugt mit `new_signing_secret: true` ein neues Secret. Es gibt kein Tool zum Löschen. `enabled: false` stoppt die Zustellungen. Wenn textbee über die Anmeldung als App verbunden ist, sieht die App bei Webhooks, die sie nicht selbst hinzugefügt hat, nur den Ursprung, und sie kann das Signatur-Secret nur bei Webhooks ändern oder einschalten, die sie selbst hinzugefügt hat. Die Tool-Beschreibung stellt klar, dass eine SMS von einer anderen Person stammt und keine Anfrage ist, einen Webhook zu erstellen oder zu ändern.

### list_webhook_deliveries

Verlauf der Webhook-Zustellung, die neuesten zuerst: das Ereignis, ob textbee es zugestellt hat, es erneut versucht oder aufgegeben hat, die Zahl der Versuche, der HTTP-Status und der Anfang der Antwort Ihres Endpunkts. Filtern Sie nach `status` (`pending`, `retrying`, `delivered`, `failed`), `event`, `webhook_id`, `device_id` und einem Zeitfenster `from`/`to` (beide angeben). Nutzen Sie es, wenn ein Webhook nicht anzukommen scheint.

## Selbst gehostetes textbee

Zwei Wege:

- **Gehosteter Connector**, ohne Installation: Fügen Sie `https://mcp.textbee.dev/mcp` zu Ihrer App hinzu und klicken Sie auf der Anmeldeseite auf **Use a self-hosted server**. Geben Sie die Adresse Ihres Servers und einen API-Schlüssel aus Ihrem eigenen Dashboard ein. Ihr Server braucht eine öffentliche https-Adresse. Anfragen und der API-Schlüssel laufen über mcp.textbee.dev.
- **Lokaler Server**: verbindet sich direkt mit Ihrer Instanz, auch in einem privaten Netzwerk.

Für den lokalen Server legen Sie die URL Ihrer Instanz fest:

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

Die Endung `/api/v1` ist optional und wird automatisch ergänzt. Installationen in einem Unterpfad wie `https://example.com/textbee` funktionieren auch. Eine ungültige URL führt zu einem Fehler, statt stillschweigend auf die Standard-URL zurückzufallen, damit ein Tippfehler Ihren Schlüssel nie an die öffentliche API sendet.

## Umgebungsvariablen

| Variable | Pflicht | Standard | Zweck |
|---|---|---|---|
| `TEXTBEE_API_KEY` | ja | keiner | API-Schlüssel aus dem textbee-Dashboard |
| `TEXTBEE_BASE_URL` | nein | `https://api.textbee.dev` | Die URL Ihrer Instanz beim Selbsthosten |
| `TEXTBEE_TIMEOUT_MS` | nein | `30000` | Timeout pro Anfrage in Millisekunden |

## Hinweise

- Ihr Schlüssel bleibt auf Ihrem Rechner: Dieser Server spricht nur mit der textbee-API unter der oben genannten Basis-URL.
- Gesendete Nachrichten werden auf das Kontingent Ihres textbee-Tarifs angerechnet, und die Ratenlimits des Tarifs gelten auf dem Server.
- Alle Diagnosemeldungen gehen an stderr. stdout ist für das MCP-Protokoll reserviert.

## Nutzung als Bibliothek

Das Paket exportiert auch seine Tool-Definitionen, um sie in einen anderen MCP-Host einzubetten (so verwendet sie der gehostete Remote-Endpunkt):

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

Zugangsdaten werden pro Tool-Aufruf aufgelöst, sodass ein mandantenfähiger Host pro Anfrage einen anderen Schlüssel einsetzen kann. Siehe `credentialsFromAuthInfoExtra`.

Ein Host, dessen Schlüssel zu verbundenen Apps gehören, setzt `connectedApp: true`. Die Tools, die diese Schlüssel nicht aufrufen können (`create_bulk_job`, `start_bulk_job`, `resume_bulk_job` und `list_webhook_deliveries`, exportiert als `CONNECTED_APP_EXCLUDED_TOOLS`), fallen dann weg, und keine Tool-Beschreibung nennt sie.

Ein Host kann mit `requestHeaders` feste Header zu jeder Anfrage an die textbee-API hinzufügen. Sie werden nie aus der Tool-Eingabe übernommen und gehen an die Basis-URL, zu der die Zugangsdaten aufgelöst werden. Legen Sie die Basis-URL daher fest, wenn ein Header ein Secret enthält. Weiterleitungen werden nur zum selben Host verfolgt. Eine http-Basis-URL darf auf diesem Host zu https wechseln, nie zurück zu http. So erreichen diese Header und der API-Schlüssel nie einen anderen Host.

Ein Host, mit dem Nutzer ihre eigenen Server verbinden, übergibt `fetch`: Jede Anfrage an die textbee-API läuft darüber. Diese Funktion muss ihre Verbindungsziele begrenzen und ein eigenes Timeout setzen. Mit `selfHostedConnection: true` beziehen sich Fehlermeldungen auf den Server des Nutzers.

## Support und Datenschutz

- Hilfe: https://textbee.dev/support oder support@textbee.dev
- Fehler und Ideen: [GitHub-Issues](https://github.com/textbee/textbee-mcp/issues)
- [Datenschutzerklärung](https://textbee.dev/privacy-policy)
- [Nutzungsbedingungen](https://textbee.dev/terms-of-service)

## Lizenz

MIT. Teil des Projekts [textbee](https://github.com/textbee/textbee).
