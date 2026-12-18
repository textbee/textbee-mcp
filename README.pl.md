<!-- Translated from README.md on 2026-12-18. When README.md changes, update this file. -->
# @textbee/mcp

[![Wersja npm](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![Licencja](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Polski**

> To tłumaczenie angielskiego README. Jeśli oba pliki się różnią, obowiązuje angielskie README.

Serwer MCP dla [textbee.dev](https://textbee.dev/pl), bramki SMS open source, która zamienia telefon z Androidem w API SMS. Dzięki niemu Claude, Cursor i każdy klient MCP wysyłają i czytają SMS-y przez Twój własny telefon, z Twojego własnego numeru.

Dwadzieścia sześć narzędzi w serwerze lokalnym, 22 w hostowanym konektorze: wysyłanie i czytanie SMS-ów, czekanie na odpowiedź, sprawdzanie doręczenia, czytanie rozmów, zadania masowej wysyłki, podgląd wykorzystania planu i sum dla konta oraz zarządzanie webhookami i szablonami wiadomości. Bez narzutu za wiadomość. Działa też z instancjami textbee na własnych serwerach.

## Konfiguracja

Potrzebujesz konta textbee i połączonego urządzenia z Androidem. Aby połączyć urządzenie, otwórz aplikację textbee na telefonie i kliknij **Sign in with textbee** (aplikacja w wersji 2.11.0 lub nowszej). W starszych wersjach aplikacji kliknij **Add device** w [panelu](https://app.textbee.dev/dashboard) i zeskanuj kod QR w aplikacji.

Hostowany konektor nie potrzebuje klucza API: logujesz się do textbee w przeglądarce. Serwer lokalny potrzebuje klucza API z panelu. Klucz daje pełny dostęp do konta, więc traktuj go jak hasło.

### claude.ai, Claude Desktop i aplikacje mobilne Claude (bez instalacji)

Korzystają one z hostowanego endpointu `https://mcp.textbee.dev/mcp`, który uruchamia te same narzędzia z tego pakietu. Inne aplikacje, które dodają zdalne serwery MCP z logowaniem, na przykład ChatGPT, Cursor, VS Code, Codex, Gemini CLI i n8n, używają tego samego adresu URL i tego samego logowania.

1. W claude.ai lub Claude Desktop otwórz **Customize**, potem **Connectors**, potem **+ Add** i **Add custom connector**.
2. Wpisz nazwę `textbee` i adres URL `https://mcp.textbee.dev/mcp`, a potem dwa razy kliknij **Continue**.
3. Wybierz **Sign in now**, zostaw klienta OAuth przy zalecanej opcji i kliknij **Add**.
4. Zaloguj się do textbee w przeglądarce i kliknij **Allow**. Jeśli masz już aktywną sesję, wystarczy jedno kliknięcie.
5. W Claude Desktop przeglądarka pokaże potem kartę claude.ai. Kliknij tam **Connect and open desktop app**.

Jedno połączenie działa w przeglądarce, w Claude Desktop i w aplikacjach mobilnych Claude (aplikacje mobilne nie mogą same dodawać konektorów). W planach Team i Enterprise właściciel najpierw dodaje konektor dla organizacji.

Konektor dostaje własny, ograniczony dostęp. Może wysyłać SMS-y z Twoich urządzeń, czytać wysłane i odebrane wiadomości oraz widzieć Twoje urządzenia. Jego narzędzia pokazują też wykorzystanie planu i sumy dla konta, wyświetlają listę rozmów i oznaczają je jako przeczytane, śledzą, wstrzymują i anulują zadania masowej wysyłki, zarządzają webhookami oraz wyświetlają, tworzą, zmieniają i usuwają szablony wiadomości. Ma 22 z 26 narzędzi: nie może utworzyć, uruchomić ani wznowić zadania masowej wysyłki, czytać historii dostarczania webhooków ani zmieniać Twojego konta, płatności ani kluczy API. textbee wysyła Ci e-mail przy każdym nowym połączeniu. Aby odłączyć aplikację, otwórz w panelu **API Keys**, a potem **Connected apps**.

### Wtyczka z umiejętnościami (Claude Code, Codex, Cursor, Gemini CLI)

Wtyczka w [`plugin/`](./plugin) łączy się z hostowanym serwerem i dodaje trzy umiejętności: wysłanie SMS-a, obsługę skrzynki odbiorczej i dodanie SMS-ów do aplikacji, którą tworzysz.

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

Codex i Cursor: zobacz [README wtyczki](./plugin/README.md).

### Claude Code

Lokalnie, z kluczem we własnej konfiguracji:

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

Albo hostowany serwer, z logowaniem do textbee w przeglądarce:

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

Potem uruchom `/mcp` w Claude Code, zaznacz `textbee` i wybierz **Authenticate**. Zaloguj się do textbee w przeglądarce i kliknij **Allow**.

### Claude Desktop (lokalnie)

Dodaj do `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`), a potem uruchom ponownie Claude Desktop:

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

Wpisz ten sam obiekt do `~/.cursor/mcp.json`. Cursor może też dodać `https://mcp.textbee.dev/mcp` jako zdalny serwer i zalogować się, klikając **Allow**. Klienty, które nie obsługują logowania, mogą użyć tego samego adresu URL i wysyłać klucz API jako `x-textbee-api-key` lub `Authorization: Bearer <key>`.

Pełny przewodnik konfiguracji: [textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp).

### Kiro

[![Dodaj do Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

Przycisk dodaje hostowany serwer. Zaloguj się do textbee w przeglądarce i kliknij **Allow**.

### Powolne pierwsze uruchomienie

`npx` pobiera pakiet przy pierwszym uruchomieniu. Jeśli Twój klient przekroczy czas oczekiwania, zainstaluj pakiet raz globalnie i wskaż w konfiguracji plik binarny:

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## Narzędzia

Każde pole czasu (`scheduled_at`, `from`, `to`, `since` i `read_at`) wymaga daty, godziny i przesunięcia względem UTC, na przykład `2026-12-15T09:00:00+03:00`, albo godziny zakończonej na `Z`. Sama data lub godzina bez przesunięcia zostaje odrzucona, więc żadna godzina nie zostanie odczytana w złej strefie czasowej.

### send_sms

Wysyła SMS na jeden lub więcej numerów telefonów lub krótkich kodów. Numery odbiorców trafiają do wysyłki dokładnie w podanej formie. Numer lokalny lub krótki kod trafia do odbiorców w kraju telefonu, który wysyła wiadomość. Dla numeru w innym kraju użyj formatu międzynarodowego z kodem kraju (na przykład `+15550100123`). Telefon do wysyłki jest wybierany automatycznie: Twoje urządzenie domyślne, a jeśli go nie ma, włączone urządzenie z najnowszym sygnałem heartbeat. Opcjonalne pola: `device_id`, `sim_number`, `sim_subscription_id` i `scheduled_at`. `sim_number` wybiera kartę SIM: `1` dla SIM 1, `2` dla SIM 2. Bez tego pola telefon używa swojej domyślnej karty SIM. Jeśli gniazdo SIM jest puste, wysyłka się nie udaje i wiadomość nigdy nie wychodzi z innej karty SIM. `sim_subscription_id` to starsza opcja. Android może ją zmienić po wymianie karty SIM, więc lepiej używaj `sim_number`. Jeśli podasz oba pola, liczy się tylko `sim_number`. Zwraca `sms_batch_id` do sprawdzania doręczeń, gdy konto korzysta z kolejki SMS, oraz czas `sent_at` do przekazania do `wait_for_incoming_sms`.

Po wysyłce przez kolejkę `send_sms` czeka do 10 sekund, aż telefon wyśle wiadomość, i podaje wynik: na przykład „Sent by the phone: 1 of 1.” lub „4 of 5 sent, 1 still waiting for the phone.” Sprawdza co 1,5 sekundy i kończy, gdy żaden odbiorca już nie czeka. Jeśli telefon nie odbierze wiadomości w tym czasie, wynik informuje, że telefon może być offline lub uśpiony. Na końcu wyniku jest następny krok dla użytkownika: raporty doręczenia zwykle przychodzą w ciągu minuty, a `get_message_status` je sprawdza. Przekaż `wait: false`, aby pominąć czekanie, na przykład przy wielu wysyłkach z rzędu. Zaplanowane wysyłki i wysyłki do ponad 100 odbiorców nie czekają.

Aby wysłać zapisany szablon, przekaż `template_id` (z `list_templates`) zamiast `message`, a wartości w `variables`, na przykład `{"name": "Ana", "order_id": "A-1042"}`. textbee wypełnia szablon i go wysyła. Brakująca lub pusta wartość dostaje wartość domyślną z szablonu albo staje się pustym tekstem. Z `strict_variables: true` zmienna bez wartości i bez wartości domyślnej zatrzymuje wysyłkę, a błąd podaje nazwy tych zmiennych.

### get_messages

Czyta wiadomości ze wszystkich urządzeń na koncie. Domyślnie zwraca odebrane wiadomości, od najnowszych. Filtruj według `direction` (`received`, `sent`, `all`), dowolnego tekstu w `search`, `sms_batch_id` (status doręczenia dla każdego odbiorcy jednej wysyłki), `device_ids` i okna czasu `from`/`to`. Obsługuje paginację kursorową, więc odpytywanie działa bez duplikatów i luk.

### list_devices

Telefony na koncie: identyfikatory, stan włączenia, który z nich wysyła domyślnie, ostatnie zgłoszenie i liczba wiadomości.

### wait_for_incoming_sms

Czeka na odebrany SMS, który spełnia warunki, na przykład odpowiedź lub potwierdzenie. Podaj `from` (numery lub nazwy nadawców, wystarczy dopasowanie jednego), `contains` (słowa lub frazy, wystarczy dopasowanie jednego, wielkość liter nie ma znaczenia) albo oba; przy obu wiadomość musi pasować do obu. Przekaż `since` (`sent_at` z `send_sms`), aby nie przegapić szybkiej odpowiedzi. `sent_at` to przybliżona dolna granica: jeśli zegary bardzo się różnią i odpowiedź mogła przyjść wcześniej, poczekaj jeszcze raz z wcześniejszym `since`. Każde wywołanie czeka do `wait_seconds` sekund (od 5 do 55, domyślnie 45) i sprawdza co 5 sekund. `stop_after: "all"` czeka, aż każdy numer z `from` wyśle pasującą wiadomość. Opcjonalne pole: `device_id`. Numer pasuje z kodem kraju, bez niego lub z zerem na początku. Numer lokalny z innym prefiksem krajowym (na przykład 8 w Rosji) nie pasuje do swojej formy międzynarodowej, więc dla takich numerów podaj numer tak, jak zapisuje go telefon, na przykład `89123456789`.

### get_message_status

Status doręczenia wysyłki. Przekaż `sms_batch_id` z `send_sms`. Pokazuje liczbę wiadomości dla każdego statusu, a potem każdego odbiorcę z jego statusem, czasem ostatniej zmiany i przyczyną błędu, dla maksymalnie 100 odbiorców. Opcjonalne pole `recipient` pokazuje jeden numer. Przy większej wysyłce przekaż `recipient` albo wywołaj `get_messages` z `sms_batch_id` i korzystaj z jego `next_cursor`.

### get_plan_and_usage

Plan, limity wiadomości, wiadomości wykorzystane i pozostałe dziś i w tym okresie, limit masowej wysyłki, używane urządzenia, webhooki i szablony oraz data odnowienia. Własne serwery, które nie mają tej ścieżki API, zgłaszają to w wyniku.

### get_account_stats

Sumy dla całego konta: wiadomości wysłane i odebrane, urządzenia i klucze API.

### list_templates

Zapisane szablony wiadomości na koncie, od ostatnio używanych: identyfikator, nazwa, nazwy zmiennych, tekst i liczba użyć. Opcjonalne pola: `search` (część nazwy), `page` i `limit` (domyślnie 25, maksymalnie 100). Wynik informuje, czy jest następna strona. Tylko odczyt. Przekaż identyfikator do `send_sms` jako `template_id`.

### create_template, update_template, delete_template

Zapisują, zmieniają i usuwają szablony. `create_template` przyjmuje `name` (nazwa od 1 do 60 znaków, unikalna na koncie) i `body` (treść od 1 do 1600 znaków). W treści `{{ name }}` to zmienna, a `{{ name | there }}` używa `there`, gdy wartość jest pusta. `update_template` przyjmuje `template_id` oraz nową wartość `name`, `body` lub obu. `delete_template` przyjmuje `template_id` i nie da się tego cofnąć. Twój plan określa, ile szablonów może mieć konto. Po osiągnięciu limitu `create_template` niczego nie zapisuje, a wynik o tym informuje. Opis narzędzi mówi, że zmiany wprowadza się tylko na Twoją prośbę.

### get_conversation

Wiadomości z jedną osobą, wysłane i odebrane, od najstarszych. `number` można zapisać z kodem kraju lub bez niego. Opcjonalne pola: `device_id`, `limit` (domyślnie 30, maksymalnie 100) i `cursor` dla starszych wiadomości. Na starszych serwerach i dla wiadomości zapisanych, zanim serwer zaczął przechowywać ujednolicony numer kontaktu, dopasowanie odbywa się po cyfrach, z tym samym ograniczeniem prefiksu krajowego co w `wait_for_incoming_sms`.

### list_conversations, count_unread_conversations, mark_conversation_read

Skrzynka odbiorcza. `list_conversations` pokazuje jeden wpis na kontakt, od najnowszych, z najnowszą wiadomością i informacją, czy jest nieprzeczytana. Opcjonalne pola: `search` (część numeru lub nazwy), `device_ids`, `limit` (domyślnie 30, maksymalnie 50) i `cursor`. Przekaż kontakt do `get_conversation` jako `number`, aby dostać cały wątek. `count_unread_conversations` liczy nieprzeczytane rozmowy, do 100. `mark_conversation_read` przyjmuje `contact` i opcjonalny czas `read_at`; wiadomość, która przyjdzie później, znowu oznacza rozmowę jako nieprzeczytaną.

### create_bulk_job, start_bulk_job

Zadanie masowej wysyłki wysyła jeden tekst lub zapisany szablon do 5000 odbiorców, każdy z własnymi wartościami zmiennych. `create_bulk_job` przyjmuje `message` lub `template_id` oraz `recipients` jako `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]`, z opcjonalnymi polami `strict_variables`, `device_id`, `sim_number` i `scheduled_at`. Limit masowej wysyłki w planie ogranicza długość listy. Narzędzie tworzy szkic i niczego nie wysyła. Wynik pokazuje prawidłowych odbiorców, każdy odrzucony wiersz z przyczyną i dokładny tekst. Agent ma polecenie pokazać Ci liczbę odbiorców i tekst oraz zapytać o zgodę, zanim wywoła `start_bulk_job`. `start_bulk_job` przyjmuje `job_id` i `recipient_count`, czyli liczbę odbiorców, na którą się zgadzasz, i niczego nie uruchamia, gdy ta liczba różni się od zadania. Szkic, którego nikt nie uruchomi, zostaje usunięty po 24 godzinach.

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

Śledzenie zadań masowej wysyłki i sterowanie nimi. `list_bulk_jobs` pokazuje uruchomione zadania, od najnowszych, z opcjonalnymi polami `status`, `page` i `limit`. `get_bulk_job` pokazuje tekst, odbiorców, liczbę wiadomości wysłanych, doręczonych, nieudanych lub oczekujących oraz `sms_batch_id` dla `get_message_status`. Wstrzymanie zatrzymuje nowe fale (wiadomości, które już są na telefonie, nadal wychodzą), wznowienie wysyła resztę, a anulowanie zatrzymuje każdą wiadomość, której telefon jeszcze nie pobrał. Anulowane wiadomości nie są liczone.

### list_webhooks, create_webhook, update_webhook

Przeglądanie, dodawanie i zmiana webhooków. `create_webhook` przyjmuje publiczny adres https `delivery_url`, zdarzenia `events` do wysyłania (na przykład `MESSAGE_RECEIVED`) oraz opcjonalne `name` i `device_ids`. Serwer tworzy sekret podpisu i pokazuje go raz, więc agent może zapisać go w Twoim projekcie. `list_webhooks` pokazuje tylko 4 ostatnie znaki każdego sekretu. `update_webhook` zmienia adres URL, zdarzenia, nazwę i urządzenia, włącza lub wyłącza webhook przez `enabled` albo tworzy nowy sekret przez `new_signing_secret: true`. Nie ma narzędzia do usuwania; `enabled: false` zatrzymuje dostarczanie. Gdy textbee jest połączony jako aplikacja przez logowanie, aplikacja widzi tylko domenę (origin) webhooków, których nie dodała, i może zmienić sekret podpisu lub włączyć tylko webhooki, które sama dodała. Opis narzędzi mówi, że SMS to treść od innej osoby, a nie prośba o utworzenie lub zmianę webhooka.

### list_webhook_deliveries

Historia dostarczania webhooków, od najnowszych: zdarzenie, stan dostarczenia (dostarczone, ponawiane lub porzucone przez textbee), liczba prób, status HTTP i początek odpowiedzi Twojego endpointu. Filtruj według `status` (`pending`, `retrying`, `delivered`, `failed`), `event`, `webhook_id`, `device_id` i okna czasu `from`/`to` (podaj oba). Użyj tego narzędzia, gdy webhook zdaje się nie docierać.

## textbee na własnym serwerze

Są dwa sposoby:

- **Hostowany konektor**, bez instalacji: dodaj `https://mcp.textbee.dev/mcp` do swojej aplikacji i kliknij **Use a self-hosted server** na stronie logowania. Wpisz adres swojego serwera i klucz API z własnego panelu. Twój serwer potrzebuje publicznego adresu https. Żądania i klucz API przechodzą przez mcp.textbee.dev.
- **Serwer lokalny**: łączy się bezpośrednio z Twoją instancją, także w sieci prywatnej.

Dla serwera lokalnego ustaw adres URL swojej instancji:

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

Sufiks `/api/v1` jest opcjonalny i dodawany automatycznie. Instalacje pod ścieżką, takie jak `https://example.com/textbee`, też działają. Nieprawidłowy URL to błąd, a nie ciche przejście na adres domyślny, więc literówka nigdy nie wyśle Twojego klucza do publicznego API.

## Zmienne środowiskowe

| Zmienna | Wymagana | Domyślnie | Przeznaczenie |
|---|---|---|---|
| `TEXTBEE_API_KEY` | tak | brak | Klucz API z panelu textbee |
| `TEXTBEE_BASE_URL` | nie | `https://api.textbee.dev` | Adres URL Twojej instancji na własnym serwerze |
| `TEXTBEE_TIMEOUT_MS` | nie | `30000` | Limit czasu jednego żądania w milisekundach |

## Uwagi

- Twój klucz zostaje na Twoim komputerze: ten serwer łączy się tylko z API textbee pod adresem bazowym podanym wyżej.
- Wysyłki wliczają się do limitu Twojego planu textbee, a limity szybkości planu obowiązują po stronie serwera.
- Wszystkie komunikaty diagnostyczne trafiają na stderr; stdout jest zarezerwowany dla protokołu MCP.

## Użycie jako biblioteki

Pakiet eksportuje też definicje swoich narzędzi, aby można je było osadzić w innym hoście MCP (w ten sposób korzysta z nich hostowany zdalny endpoint):

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

Dane uwierzytelniające są ustalane przy każdym wywołaniu narzędzia, więc host obsługujący wielu klientów może wstrzyknąć inny klucz dla każdego żądania. Zobacz `credentialsFromAuthInfoExtra`.

Host, którego klucze należą do połączonych aplikacji, ustawia `connectedApp: true`. Narzędzia, których te klucze nie mogą wywołać (`create_bulk_job`, `start_bulk_job`, `resume_bulk_job` i `list_webhook_deliveries`, eksportowane jako `CONNECTED_APP_EXCLUDED_TOOLS`), są wtedy pomijane i żaden opis narzędzia ich nie wymienia.

Host może dodać stałe nagłówki do każdego żądania do API textbee przez `requestHeaders`. Nigdy nie pochodzą one z danych wejściowych narzędzi i trafiają pod adres bazowy, który wynika z danych uwierzytelniających, więc przypnij adres bazowy, gdy nagłówek zawiera sekret. Przekierowania są wykonywane tylko w obrębie tego samego hosta. Bazowy adres http może przejść na https na tym hoście, nigdy z powrotem na http. Dzięki temu te nagłówki i klucz API nigdy nie trafiają do innego hosta.

Host, który pozwala użytkownikom łączyć własne serwery, przekazuje `fetch`: każde żądanie do API textbee przechodzi przez tę funkcję. Musi ona ograniczać, dokąd się łączy, i ustawiać własny limit czasu. Z `selfHostedConnection: true` komunikaty błędów mówią o serwerze użytkownika.

## Pomoc i prywatność

- Pomoc: https://textbee.dev/support lub support@textbee.dev
- Błędy i pomysły: [zgłoszenia na GitHubie](https://github.com/textbee/textbee-mcp/issues)
- [Polityka prywatności](https://textbee.dev/privacy-policy)
- [Regulamin](https://textbee.dev/terms-of-service)

## Licencja

MIT. Część projektu [textbee](https://github.com/textbee/textbee).
