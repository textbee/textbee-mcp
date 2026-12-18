<!-- Translated from README.md on 2026-12-18. When README.md changes, update this file. -->
# @textbee/mcp

[![version npm](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![licence](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · **Français** · [Deutsch](README.de.md) · [Polski](README.pl.md)

> Ceci est une traduction du README en anglais. En cas de différence, le README en anglais fait foi.

Serveur MCP pour [textbee.dev](https://textbee.dev/fr), la passerelle SMS open source qui transforme un téléphone Android en API SMS. Il permet à Claude, à Cursor et à tout client MCP d’envoyer et de lire des SMS avec votre propre téléphone et votre propre numéro.

Vingt-six outils dans le serveur local, 22 dans le connecteur hébergé : envoyer et lire des SMS, attendre une réponse, vérifier la remise des messages, lire les conversations, gérer des envois groupés, voir l’utilisation de l’offre et les totaux du compte, et gérer les webhooks et les modèles de message. Sans supplément par message. Compatible avec les instances textbee auto-hébergées.

## Configuration

Il vous faut un compte textbee avec un appareil Android connecté. Pour connecter l’appareil, ouvrez l’app textbee sur le téléphone et appuyez sur **Sign in with textbee** (app 2.11.0 ou une version ultérieure). Avec les anciennes versions de l’app, cliquez sur **Add device** dans le [tableau de bord](https://app.textbee.dev/dashboard) et scannez le code QR avec l’app.

Le connecteur hébergé n’a pas besoin de clé API : vous vous connectez à textbee dans le navigateur. Le serveur local a besoin d’une clé API du tableau de bord. La clé donne un accès complet au compte ; protégez-la comme un mot de passe.

### claude.ai, Claude Desktop et les apps mobiles Claude (sans installation)

Ils utilisent l’endpoint hébergé `https://mcp.textbee.dev/mcp`, qui exécute les mêmes outils que ce paquet. Les autres apps qui ajoutent des serveurs MCP distants avec connexion, comme ChatGPT, Cursor, VS Code, Codex, Gemini CLI et n8n, utilisent la même URL et la même connexion.

1. Dans claude.ai ou Claude Desktop, ouvrez **Customize**, puis **Connectors**, puis **+ Add** et **Add custom connector**.
2. Saisissez le nom `textbee` et l’URL `https://mcp.textbee.dev/mcp`, puis cliquez sur **Continue**, puis de nouveau sur **Continue**.
3. Choisissez **Sign in now**, laissez le client OAuth sur l’option recommandée et cliquez sur **Add**.
4. Connectez-vous à textbee dans le navigateur et cliquez sur **Allow**. Si vous êtes déjà connecté, il suffit d’un clic.
5. Dans Claude Desktop, le navigateur affiche ensuite un onglet claude.ai. Cliquez sur **Connect and open desktop app** dans cet onglet.

Une seule connexion fonctionne sur le web, dans Claude Desktop et dans les apps mobiles Claude (les apps mobiles ne peuvent pas ajouter de connecteurs elles-mêmes). Avec les offres Team et Enterprise, un propriétaire doit d’abord ajouter le connecteur pour l’organisation.

Le connecteur dispose de son propre accès, aux droits limités. Il peut envoyer des SMS depuis vos appareils, lire les messages envoyés et reçus, et voir vos appareils. Ses outils affichent aussi l’utilisation de l’offre et les totaux du compte, listent les conversations et les marquent comme lues, suivent, mettent en pause et annulent les envois groupés, gèrent les webhooks, et listent, créent, modifient et suppriment les modèles de message. Il dispose de 22 des 26 outils : il ne peut pas créer, lancer ni reprendre un envoi groupé, lire l’historique d’envoi des webhooks, ni modifier votre compte, votre facturation ou vos clés API. textbee vous envoie un e-mail pour chaque nouvelle connexion. Pour déconnecter une app, ouvrez **API Keys**, puis **Connected apps** dans le tableau de bord.

### Plugin avec skills (Claude Code, Codex, Cursor, Gemini CLI)

Le plugin du dossier [`plugin/`](./plugin) connecte le serveur hébergé et ajoute trois skills : envoyer un SMS, traiter la boîte de réception, et ajouter les SMS à une app que vous développez.

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

Pour Codex et Cursor, consultez le [README du plugin](./plugin/README.md).

### Claude Code

En local, avec la clé dans votre propre configuration :

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

Ou en mode hébergé, avec une connexion à textbee dans le navigateur :

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

Exécutez ensuite `/mcp` dans Claude Code, sélectionnez `textbee` et choisissez **Authenticate**. Connectez-vous à textbee dans le navigateur et cliquez sur **Allow**.

### Claude Desktop (local)

Ajoutez ceci à `claude_desktop_config.json` (macOS : `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows : `%APPDATA%\Claude\claude_desktop_config.json`), puis redémarrez Claude Desktop :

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

Le même objet dans `~/.cursor/mcp.json`. Cursor peut aussi ajouter `https://mcp.textbee.dev/mcp` comme serveur distant et se connecter avec **Allow**. Les clients qui ne peuvent pas se connecter peuvent utiliser la même URL et envoyer une clé API dans `x-textbee-api-key` ou `Authorization: Bearer <key>`.

Guide de configuration complet : [textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp).

### Kiro

[![Ajouter à Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

Le bouton ajoute le serveur hébergé. Connectez-vous à textbee dans le navigateur et cliquez sur **Allow**.

### Premier démarrage lent

`npx` télécharge le paquet au premier lancement. Si votre client dépasse son délai d’attente, installez le paquet une fois en global et faites pointer la configuration vers le binaire :

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## Outils

Chaque paramètre horaire (`scheduled_at`, `from`, `to`, `since` et `read_at`) exige une date, une heure et un décalage UTC, par exemple `2026-12-15T09:00:00+03:00`, ou une heure qui se termine par `Z`. Une date seule ou une heure sans décalage est refusée, pour qu’aucune heure ne soit lue dans le mauvais fuseau horaire.

### send_sms

Envoie un SMS à un ou plusieurs numéros de téléphone ou numéros courts. Les destinataires sont utilisés tels quels. Un numéro local ou un numéro court atteint les destinataires dans le pays du téléphone qui envoie. Pour un numéro dans un autre pays, utilisez le format international avec l’indicatif du pays (par exemple `+15550100123`). Le téléphone d’envoi est choisi automatiquement : votre appareil par défaut, sinon l’appareil activé dont le dernier signal de présence est le plus récent. Paramètres facultatifs : `device_id`, `sim_number`, `sim_subscription_id` et `scheduled_at`. `sim_number` choisit la SIM : `1` pour la SIM 1, `2` pour la SIM 2. Sans ce paramètre, le téléphone utilise sa SIM par défaut. Si l’emplacement SIM est vide, le message échoue et n’est jamais envoyé depuis une autre SIM. `sim_subscription_id` est une ancienne option. Android peut la modifier après un changement de SIM : préférez donc `sim_number`. Si les deux sont fournis, seul `sim_number` est utilisé. Renvoie un `sms_batch_id` pour vérifier la remise des messages quand le compte utilise la file d’envoi SMS, et une heure `sent_at` à passer à `wait_for_incoming_sms`.

Après un envoi mis en file, `send_sms` attend jusqu’à 10 secondes que le téléphone envoie le message, puis le signale : par exemple « Sent by the phone: 1 of 1. » ou « 4 of 5 sent, 1 still waiting for the phone. » Il vérifie toutes les 1,5 seconde et répond dès qu’aucun destinataire n’est en attente. Si le téléphone n’a pas récupéré le message dans ce délai, le résultat indique que le téléphone est peut-être hors ligne ou en veille. Le résultat se termine par une prochaine étape pour l’utilisateur : les accusés de réception arrivent en général en moins d’une minute, et `get_message_status` les vérifie. Passez `wait: false` pour ne pas attendre, par exemple pour de nombreux envois à la suite. Les envois programmés, et les envois à plus de 100 destinataires, n’attendent pas.

Pour envoyer un modèle enregistré, passez `template_id` (obtenu avec `list_templates`) à la place de `message`, et les valeurs dans `variables`, par exemple `{"name": "Ana", "order_id": "A-1042"}`. textbee remplit le modèle et l’envoie. Une valeur manquante ou vide prend la valeur par défaut du modèle, ou devient un texte vide. Avec `strict_variables: true`, une variable sans valeur et sans valeur par défaut bloque l’envoi, et l’erreur nomme les variables.

### get_messages

Lit les messages de tous les appareils du compte. Par défaut : les messages reçus, du plus récent au plus ancien. Filtres : `direction` (`received`, `sent`, `all`), `search` en texte libre, `sms_batch_id` (statut de remise par destinataire d’un envoi), `device_ids`, et une plage de temps `from`/`to`. Prend en charge la pagination par curseur pour interroger l’API régulièrement sans doublons ni trous.

### list_devices

Les téléphones du compte : identifiants, activation, appareil d’envoi par défaut, dernier signal de présence et nombre de messages.

### wait_for_incoming_sms

Attend un SMS reçu qui correspond, par exemple une réponse ou une confirmation. Indiquez `from` (numéros ou noms d’expéditeur, un seul suffit), `contains` (mots ou expressions, un seul suffit, sans tenir compte de la casse), ou les deux ; avec les deux, un message doit correspondre aux deux. Passez `since` (le `sent_at` de `send_sms`) pour ne pas manquer une réponse rapide. `sent_at` est une borne inférieure approximative : si les horloges diffèrent beaucoup et qu’une réponse a pu arriver avant, attendez de nouveau avec un `since` plus ancien. Chaque appel attend jusqu’à `wait_seconds` (de 5 à 55, 45 par défaut) et vérifie toutes les 5 secondes. `stop_after: "all"` attend que chaque numéro de `from` ait envoyé un message qui correspond. `device_id` est facultatif. Un numéro correspond avec ou sans l’indicatif du pays, ou avec un 0 initial. Un numéro local avec un autre préfixe interurbain (par exemple le 8 en Russie) ne correspond pas à sa forme internationale : pour ces numéros, passez le numéro tel que le téléphone l’enregistre, par exemple `89123456789`.

### get_message_status

Statut de remise d’un envoi. Passez le `sms_batch_id` renvoyé par `send_sms`. Affiche le nombre de messages par statut, puis chaque destinataire avec son statut, l’heure du dernier changement et la raison d’un échec, pour 100 destinataires maximum. Le paramètre facultatif `recipient` affiche un seul numéro. Pour un lot plus grand, passez `recipient`, ou appelez `get_messages` avec `sms_batch_id` et suivez son `next_cursor`.

### get_plan_and_usage

L’offre, les limites de messages, les messages utilisés et restants aujourd’hui et sur la période, la limite d’envoi groupé, les appareils, les webhooks et les modèles utilisés, et la date de renouvellement. Les serveurs auto-hébergés qui n’ont pas cette route le signalent.

### get_account_stats

Les totaux de tout le compte : messages envoyés et reçus, appareils et clés API.

### list_templates

Les modèles de message enregistrés sur le compte, du plus récemment utilisé au moins récent : identifiant, nom, noms des variables, texte et nombre d’utilisations. Paramètres facultatifs : `search` (une partie du nom), `page` et `limit` (25 par défaut, 100 maximum). Le résultat indique s’il existe une page suivante. Lecture seule. Passez un identifiant à `send_sms` comme `template_id`.

### create_template, update_template, delete_template

Enregistrent, modifient et suppriment des modèles. `create_template` prend un `name` (de 1 à 60 caractères, unique sur le compte) et un `body` (de 1 à 1 600 caractères). Dans le corps, `{{ name }}` est une variable, et `{{ name | there }}` utilise `there` quand la valeur est vide. `update_template` prend le `template_id` et un nouveau `name`, un nouveau `body`, ou les deux. `delete_template` prend le `template_id` et ne peut pas être annulé. Votre offre fixe le nombre de modèles que le compte peut contenir. À la limite, `create_template` n’enregistre rien, et le résultat le signale. La description de l’outil précise que les modifications se font uniquement à votre demande.

### get_conversation

Les messages échangés avec une personne, envoyés et reçus, du plus ancien au plus récent. Le `number` peut être écrit avec ou sans l’indicatif du pays. Paramètres facultatifs : `device_id`, `limit` (30 par défaut, 100 maximum) et `cursor` pour les messages plus anciens. Sur les anciens serveurs, et pour les messages enregistrés avant que le serveur ne stocke un numéro de contact normalisé, la correspondance se fait par les chiffres, avec la même limite de préfixe interurbain que `wait_for_incoming_sms`.

### list_conversations, count_unread_conversations, mark_conversation_read

La boîte de réception. `list_conversations` affiche une entrée par contact, de la plus récente à la plus ancienne, avec le message le plus récent et s’il est non lu. Paramètres facultatifs : `search` (une partie d’un numéro ou d’un nom), `device_ids`, `limit` (30 par défaut, 50 maximum) et `cursor`. Passez un contact à `get_conversation` comme `number` pour obtenir toute la conversation. `count_unread_conversations` compte les conversations non lues, jusqu’à 100. `mark_conversation_read` prend le `contact` et une heure `read_at` facultative ; un message qui arrive plus tard la rend de nouveau non lue.

### create_bulk_job, start_bulk_job

Un envoi groupé transmet un seul texte, ou un modèle enregistré, à 5 000 destinataires maximum, chacun avec ses propres valeurs de variables. `create_bulk_job` prend `message` ou `template_id`, et `recipients` sous la forme `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]`, avec les paramètres facultatifs `strict_variables`, `device_id`, `sim_number` et `scheduled_at`. La limite d’envoi groupé de l’offre plafonne la liste. L’outil crée un brouillon et n’envoie rien. Le résultat affiche les destinataires valides, chaque ligne refusée avec le motif du refus, et le texte exact. L’agent a pour consigne de vous montrer le nombre de destinataires et le texte, et de vous demander votre accord avant d’appeler `start_bulk_job`. `start_bulk_job` prend le `job_id` et le `recipient_count` que vous avez validé, et ne lance rien si ce nombre ne correspond pas à l’envoi groupé. Un brouillon qui n’est pas lancé est supprimé après 24 heures.

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

Suivent et contrôlent les envois groupés. `list_bulk_jobs` affiche les envois groupés lancés, du plus récent au plus ancien, avec les paramètres facultatifs `status`, `page` et `limit`. `get_bulk_job` affiche le texte, les destinataires, le nombre de messages envoyés, remis, échoués ou en attente, et le `sms_batch_id` pour `get_message_status`. La pause arrête les nouvelles vagues (les messages déjà sur le téléphone partent quand même), la reprise envoie le reste, et l’annulation arrête tous les messages que le téléphone n’a pas encore reçus. Les messages annulés ne sont pas décomptés.

### list_webhooks, create_webhook, update_webhook

Affichent, ajoutent et modifient des webhooks. `create_webhook` prend une `delivery_url` publique en https, les `events` à envoyer (par exemple `MESSAGE_RECEIVED`), et les paramètres facultatifs `name` et `device_ids`. Le serveur crée le secret de signature et l’affiche une seule fois, pour que l’agent puisse l’enregistrer dans votre projet. `list_webhooks` n’affiche que les 4 derniers caractères de chaque secret. `update_webhook` modifie l’URL, les événements, le nom et les appareils, active ou désactive un webhook avec `enabled`, ou crée un nouveau secret avec `new_signing_secret: true`. Il n’existe aucun outil de suppression ; `enabled: false` arrête les envois. Quand textbee est ajouté à une app par connexion à votre compte, l’app ne voit que l’origine des webhooks qu’elle n’a pas ajoutés, et elle ne peut changer le secret de signature d’un webhook, ou l’activer, que si elle l’a ajouté. La description de l’outil précise qu’un SMS est un contenu envoyé par une autre personne, et non une demande de création ou de modification de webhook.

### list_webhook_deliveries

L’historique d’envoi des webhooks, du plus récent au plus ancien : l’événement, si textbee l’a remis, s’il réessaie ou s’il a abandonné, le nombre de tentatives, le statut HTTP et le début de la réponse de votre endpoint. Filtres : `status` (`pending`, `retrying`, `delivered`, `failed`), `event`, `webhook_id`, `device_id`, et une plage de temps `from`/`to` (indiquez les deux). Utilisez-le quand un webhook ne semble pas arriver.

## textbee auto-hébergé

Deux possibilités :

- **Connecteur hébergé**, rien à installer : ajoutez `https://mcp.textbee.dev/mcp` à votre app et cliquez sur **Use a self-hosted server** sur la page de connexion. Saisissez l’adresse de votre serveur et une clé API de votre propre tableau de bord. Votre serveur a besoin d’une adresse https publique. Les requêtes et la clé API passent par mcp.textbee.dev.
- **Serveur local** : se connecte directement à votre instance, y compris sur un réseau privé.

Pour le serveur local, définissez l’URL de votre instance :

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

Le suffixe `/api/v1` est facultatif et ajouté automatiquement. Les déploiements dans un sous-chemin comme `https://example.com/textbee` fonctionnent aussi. Une URL invalide provoque une erreur au lieu d’un repli silencieux : une faute de frappe n’envoie donc jamais votre clé à l’API publique.

## Variables d’environnement

| Variable | Obligatoire | Valeur par défaut | Rôle |
|---|---|---|---|
| `TEXTBEE_API_KEY` | oui | aucune | Clé API du tableau de bord textbee |
| `TEXTBEE_BASE_URL` | non | `https://api.textbee.dev` | L’URL de votre instance en auto-hébergement |
| `TEXTBEE_TIMEOUT_MS` | non | `30000` | Délai d’expiration par requête, en millisecondes |

## Remarques

- Votre clé reste sur votre machine : ce serveur communique uniquement avec l’API textbee à l’URL de base ci-dessus.
- Les envois sont décomptés du quota de votre offre textbee, et les limites de débit de l’offre s’appliquent côté serveur.
- Tous les diagnostics vont sur stderr ; stdout est réservé au protocole MCP.

## Utilisation comme bibliothèque

Le paquet exporte aussi ses définitions d’outils pour les intégrer dans un autre hôte MCP (c’est ainsi que l’endpoint distant hébergé les réutilise) :

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

Les identifiants sont résolus à chaque appel d’outil : un hôte multi-tenant peut donc injecter une clé différente par requête. Voir `credentialsFromAuthInfoExtra`.

Un hôte dont les clés appartiennent à des apps connectées définit `connectedApp: true`. Les outils que ces clés ne peuvent pas appeler (`create_bulk_job`, `start_bulk_job`, `resume_bulk_job` et `list_webhook_deliveries`, exportés sous le nom `CONNECTED_APP_EXCLUDED_TOOLS`) sont alors retirés, et aucune description d’outil ne les nomme.

Un hôte peut ajouter des en-têtes fixes à chaque requête vers l’API textbee avec `requestHeaders`. Ils ne viennent jamais des entrées des outils, et ils partent vers l’URL de base résolue par les identifiants, quelle qu’elle soit : fixez donc l’URL de base quand un en-tête contient un secret. Les redirections ne sont suivies que vers le même hôte. Une URL de base en http peut passer en https sur cet hôte, jamais revenir en http. Ainsi, ces en-têtes et la clé API n’atteignent jamais un autre hôte.

Un hôte qui permet aux utilisateurs de connecter leurs propres serveurs passe `fetch` : chaque requête vers l’API textbee passe par cette fonction. Elle doit limiter les destinations de connexion et définir son propre délai d’expiration. Avec `selfHostedConnection: true`, les messages d’erreur mentionnent le serveur de l’utilisateur.

## Support et confidentialité

- Aide : https://textbee.dev/support ou support@textbee.dev
- Bugs et idées : [tickets GitHub](https://github.com/textbee/textbee-mcp/issues)
- [Politique de confidentialité](https://textbee.dev/privacy-policy)
- [Conditions d’utilisation](https://textbee.dev/terms-of-service)

## Licence

MIT. Fait partie du projet [textbee](https://github.com/textbee/textbee).
