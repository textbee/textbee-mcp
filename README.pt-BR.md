<!-- Translated from README.md on 2026-12-18. When README.md changes, update this file. -->
# @textbee/mcp

[![versão no npm](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![licença](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · **Português (Brasil)** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Polski](README.pl.md)

> Esta é uma tradução do README em inglês. Se os dois forem diferentes, o README em inglês é o correto.

Servidor MCP para o [textbee.dev](https://textbee.dev/pt), o gateway SMS de código aberto que transforma um celular Android em uma API de SMS. Dá ao Claude, ao Cursor e a qualquer cliente MCP a capacidade de enviar e ler SMS pelo seu próprio celular e com seu próprio número.

Vinte e seis ferramentas no servidor local, 22 no conector hospedado: enviar e ler SMS, esperar uma resposta, verificar a entrega, ler conversas, executar envios em massa, ver o uso do plano e os totais da conta, e gerenciar webhooks e modelos de mensagem. Sem custo extra por mensagem, funciona com instâncias auto-hospedadas do textbee.

## Configuração

Você precisa de uma conta no textbee com um dispositivo Android conectado. Para conectar o dispositivo, abra o app do textbee no celular e toque em **Sign in with textbee** (app 2.11.0 ou mais recente). Em versões mais antigas do app, clique em **Add device** no [painel](https://app.textbee.dev/dashboard) e escaneie o código QR com o app.

O conector hospedado não precisa de chave de API: você entra no textbee pelo navegador. O servidor local precisa de uma chave de API do painel. A chave tem acesso total à conta; trate-a como uma senha.

### claude.ai, Claude Desktop e os apps móveis do Claude (sem instalação)

Eles usam o endpoint hospedado em `https://mcp.textbee.dev/mcp`, que roda as mesmas ferramentas deste pacote. Outros apps que adicionam servidores MCP remotos com login, como ChatGPT, Cursor, VS Code, Codex, Gemini CLI e n8n, usam a mesma URL e o mesmo login.

1. No claude.ai ou no Claude Desktop, abra **Customize**, depois **Connectors**, depois **+ Add** e **Add custom connector**.
2. Digite o nome `textbee` e a URL `https://mcp.textbee.dev/mcp` e clique em **Continue** duas vezes.
3. Escolha **Sign in now**, deixe o cliente OAuth na opção recomendada e clique em **Add**.
4. Entre no textbee pelo navegador e clique em **Allow**. Se você já tiver entrado na sua conta, basta um clique.
5. No Claude Desktop, o navegador então mostra uma aba do claude.ai. Clique em **Connect and open desktop app** nessa aba.

Uma conexão funciona na web, no Claude Desktop e nos apps móveis do Claude (os apps móveis não conseguem adicionar conectores por conta própria). Nos planos Team e Enterprise, um proprietário precisa primeiro adicionar o conector à organização.

O conector recebe um acesso próprio e limitado. Ele pode enviar SMS pelos seus dispositivos, ler mensagens enviadas e recebidas e ver seus dispositivos. As ferramentas dele também mostram o uso do plano e os totais da conta, listam conversas e as marcam como lidas, acompanham, pausam e cancelam envios em massa, gerenciam webhooks e listam, criam, alteram e excluem modelos de mensagem. Ele tem 22 das 26 ferramentas: não pode criar, iniciar nem retomar um envio em massa, ler o histórico de entregas de webhooks nem alterar sua conta, sua cobrança ou suas chaves de API. O textbee envia um e-mail para você a cada nova conexão. Para desconectar um app, abra **API Keys** e depois **Connected apps** no painel.

### Plugin com skills (Claude Code, Codex, Cursor, Gemini CLI)

O plugin em [`plugin/`](./plugin) conecta o servidor hospedado e adiciona três skills: enviar um SMS, processar a caixa de entrada e adicionar SMS a um app que você está desenvolvendo.

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

Para Codex e Cursor, veja o [README do plugin](./plugin/README.md).

### Claude Code

Local, com a chave na sua própria configuração:

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

Ou hospedado, com login no textbee pelo navegador:

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

Depois rode `/mcp` no Claude Code, selecione `textbee` e escolha **Authenticate**. Entre no textbee pelo navegador e clique em **Allow**.

### Claude Desktop (local)

Adicione ao `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`) e reinicie o Claude Desktop:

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

O mesmo objeto em `~/.cursor/mcp.json`. O Cursor também pode adicionar `https://mcp.textbee.dev/mcp` como servidor remoto e fazer login com **Allow**. Clientes que não conseguem fazer login podem usar a mesma URL e enviar uma chave de API como `x-textbee-api-key` ou `Authorization: Bearer <key>`.

Guia completo de configuração: [textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp).

### Kiro

[![Adicionar ao Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

O botão adiciona o servidor hospedado. Entre no textbee pelo navegador e clique em **Allow**.

### Primeira inicialização lenta

O `npx` baixa o pacote na primeira execução. Se seu cliente atingir o tempo limite enquanto espera, instale o pacote globalmente uma vez e aponte a configuração para o binário:

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## Ferramentas

Toda entrada de tempo (`scheduled_at`, `from`, `to`, `since` e `read_at`) precisa de data, hora e offset de UTC, como `2026-12-15T09:00:00+03:00`, ou de uma hora terminada em `Z`. Uma data sozinha ou uma hora sem offset é recusada, para que nenhum horário seja lido no fuso horário errado.

### send_sms

Envia um SMS para um ou mais números de telefone ou short codes. Os números são usados exatamente como foram informados. Um número local ou short code alcança destinatários no país do celular que faz o envio. Para um número de outro país, use o formato internacional com o código do país (por exemplo `+15550100123`). O celular que faz o envio é escolhido automaticamente: seu dispositivo padrão, ou então o dispositivo ativado com o heartbeat mais recente. Opcionais: `device_id`, `sim_number`, `sim_subscription_id` e `scheduled_at`. `sim_number` escolhe o SIM: `1` para o SIM 1, `2` para o SIM 2. Sem ele, o celular usa o SIM padrão. Se o slot do SIM estiver vazio, a mensagem falha e nunca é enviada por outro SIM. `sim_subscription_id` é uma opção mais antiga. O Android pode alterá-lo depois de uma troca de SIM, então prefira `sim_number`. Se os dois forem informados, só `sim_number` é usado. Retorna um `sms_batch_id` para verificar a entrega quando a conta usa a fila de SMS, e um horário `sent_at` para passar a `wait_for_incoming_sms`.

Depois de um envio pela fila, `send_sms` espera até 10 segundos para o celular enviar a mensagem e informa o resultado: por exemplo “Sent by the phone: 1 of 1.” ou “4 of 5 sent, 1 still waiting for the phone.” A ferramenta verifica a cada 1,5 segundo e retorna assim que nenhum destinatário estiver esperando. Se o celular não tiver buscado a mensagem nesse tempo, o resultado diz que o celular pode estar offline ou em repouso. O resultado termina com um próximo passo para o usuário: os relatórios de entrega costumam chegar em até um minuto, e `get_message_status` verifica esses relatórios. Passe `wait: false` para pular a espera, por exemplo em muitos envios seguidos. Envios agendados, e envios para mais de 100 destinatários, não esperam.

Para enviar um modelo salvo, passe `template_id` (de `list_templates`) no lugar de `message`, e os valores em `variables`, por exemplo `{"name": "Ana", "order_id": "A-1042"}`. O textbee preenche o modelo e o envia. Um valor ausente ou vazio recebe o padrão do modelo, ou vira texto vazio. Com `strict_variables: true`, uma variável sem valor e sem padrão interrompe o envio, e o erro cita as variáveis.

### get_messages

Lê mensagens de todos os dispositivos da conta. Por padrão, mostra as mensagens recebidas, das mais recentes para as mais antigas. Filtre por `direction` (`received`, `sent`, `all`), busca de texto livre `search`, `sms_batch_id` (status de entrega por destinatário de um envio), `device_ids` e uma janela de tempo `from`/`to`. Aceita paginação por cursor para consultas periódicas sem duplicatas nem lacunas.

### list_devices

Os celulares da conta: IDs, se cada um está ativado, qual envia por padrão, último contato com o servidor e contagem de mensagens.

### wait_for_incoming_sms

Espera um SMS recebido que atenda aos filtros, como uma resposta ou uma confirmação. Informe `from` (números ou nomes de remetente, qualquer um corresponde), `contains` (palavras ou frases, qualquer uma corresponde, sem diferenciar maiúsculas de minúsculas), ou os dois; com os dois, a mensagem precisa corresponder aos dois. Passe `since` (o `sent_at` de `send_sms`) para não perder uma resposta rápida. `sent_at` é um limite inferior aproximado: se os relógios forem muito diferentes e uma resposta puder ter chegado antes dele, espere de novo com um `since` anterior. Cada chamada espera até `wait_seconds` (5 a 55, padrão 45) e verifica a cada 5 segundos. `stop_after: "all"` espera até que cada número em `from` tenha enviado uma mensagem correspondente. Opcional: `device_id`. Um número corresponde com ou sem o código do país, ou com ou sem um 0 inicial. Um número local com outro prefixo de tronco (por exemplo o 8 da Rússia) não corresponde à forma internacional, então, para esses números, passe o número como o celular o armazena, por exemplo `89123456789`.

### get_message_status

Status de entrega de um envio. Passe o `sms_batch_id` de `send_sms`. Mostra uma contagem por status e depois cada destinatário com o status, o horário da última mudança e o motivo de uma falha, para até 100 destinatários. O parâmetro opcional `recipient` mostra só um número. Para um lote maior, passe `recipient` ou chame `get_messages` com `sms_batch_id` e siga o `next_cursor`.

### get_plan_and_usage

O plano, os limites de mensagens, as mensagens usadas e restantes hoje e neste período, o limite de envio em massa, os dispositivos, webhooks e modelos em uso, e a data de renovação. Em servidores auto-hospedados sem essa rota, o resultado informa isso.

### get_account_stats

Totais da conta inteira: mensagens enviadas e recebidas, dispositivos e chaves de API.

### list_templates

Os modelos de mensagem salvos na conta, dos usados mais recentemente para os usados há mais tempo: ID, nome, nomes das variáveis, texto e quantas vezes cada um foi usado. Opcionais: `search` (parte do nome), `page` e `limit` (padrão 25, até 100). O resultado informa quando há uma próxima página. Somente leitura. Passe um ID para `send_sms` como `template_id`.

### create_template, update_template, delete_template

Salvam, alteram e excluem modelos. `create_template` recebe um `name` (1 a 60 caracteres, único na conta) e um `body` (1 a 1.600 caracteres). No corpo, `{{ name }}` é uma variável, e `{{ name | there }}` usa `there` quando o valor está vazio. `update_template` recebe o `template_id` e um novo `name`, um novo `body` ou os dois. `delete_template` recebe o `template_id` e não pode ser desfeito. Seu plano define quantos modelos a conta pode ter. Quando a conta atinge o limite, `create_template` não salva nada, e o resultado informa isso. A descrição da ferramenta diz para só fazer alterações quando você pedir.

### get_conversation

As mensagens com uma pessoa, enviadas e recebidas, das mais antigas para as mais recentes. O `number` pode ser escrito com ou sem o código do país. Opcionais: `device_id`, `limit` (padrão 30, até 100) e `cursor` para mensagens mais antigas. Em servidores mais antigos, e para mensagens armazenadas antes de o servidor guardar um número de contato padronizado, a comparação é feita pelos dígitos, com o mesmo limite de prefixo de tronco de `wait_for_incoming_sms`.

### list_conversations, count_unread_conversations, mark_conversation_read

A caixa de entrada. `list_conversations` mostra uma entrada por contato, das mais recentes para as mais antigas, com a mensagem mais recente e se ela ainda não foi lida. Opcionais: `search` (parte de um número ou nome), `device_ids`, `limit` (padrão 30, até 50) e `cursor`. Passe um contato para `get_conversation` como `number` para ver a conversa completa. `count_unread_conversations` conta as conversas não lidas, até 100. `mark_conversation_read` recebe o `contact` e um horário `read_at` opcional; uma mensagem que chega depois marca a conversa como não lida de novo.

### create_bulk_job, start_bulk_job

Um envio em massa envia um texto, ou um modelo salvo, para até 5.000 destinatários, cada um com os próprios valores de variáveis. `create_bulk_job` recebe `message` ou `template_id`, e `recipients` como `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]`, com `strict_variables`, `device_id`, `sim_number` e `scheduled_at` opcionais. O limite de envio em massa do plano define o tamanho máximo da lista. A ferramenta cria um rascunho e não envia nada. O resultado mostra os destinatários válidos, cada linha recusada com o motivo, e o texto exato. O agente recebe a instrução de mostrar a você o número de destinatários e o texto e de perguntar antes de chamar `start_bulk_job`. `start_bulk_job` recebe o `job_id` e o `recipient_count` que você aprovou, e não inicia nada quando o número não bate com o do envio. Um rascunho que não é iniciado é excluído depois de 24 horas.

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

Acompanham e controlam envios em massa. `list_bulk_jobs` mostra os envios iniciados, dos mais recentes para os mais antigos, com `status`, `page` e `limit` opcionais. `get_bulk_job` mostra o texto, os destinatários, quantas mensagens foram enviadas, entregues, com falha ou em espera, e o `sms_batch_id` para `get_message_status`. Pausar interrompe novas ondas (as mensagens que já estão no celular ainda são enviadas), retomar envia o resto, e cancelar interrompe todas as mensagens que o celular ainda não recebeu. As mensagens canceladas não são contadas.

### list_webhooks, create_webhook, update_webhook

Mostram, adicionam e alteram webhooks. `create_webhook` recebe uma `delivery_url` https pública, os `events` a enviar (por exemplo `MESSAGE_RECEIVED`) e `name` e `device_ids` opcionais. O servidor gera o segredo de assinatura e o mostra uma única vez, para que o agente possa salvá-lo no seu projeto. `list_webhooks` mostra só os últimos 4 caracteres de cada segredo. `update_webhook` altera a URL, os eventos, o nome e os dispositivos, ativa ou desativa um webhook com `enabled`, ou gera um novo segredo com `new_signing_secret: true`. Não existe ferramenta de exclusão; `enabled: false` interrompe as entregas. Quando o textbee está conectado como app pelo login, o app vê só a origem dos webhooks que ele não adicionou, e só pode trocar o segredo de assinatura ou ativar os webhooks que ele mesmo adicionou. A descrição da ferramenta diz que um SMS é conteúdo de outra pessoa, não um pedido para criar ou alterar um webhook.

### list_webhook_deliveries

Histórico de entregas de webhooks, das mais recentes para as mais antigas: o evento, se o textbee entregou, está tentando de novo ou desistiu, o número de tentativas, o status HTTP e o início da resposta do seu endpoint. Filtre por `status` (`pending`, `retrying`, `delivered`, `failed`), `event`, `webhook_id`, `device_id` e uma janela de tempo `from`/`to` (informe os dois). Use quando um webhook parecer não chegar.

## textbee auto-hospedado

Há duas formas:

- **Conector hospedado**, nada para instalar: adicione `https://mcp.textbee.dev/mcp` ao seu app e clique em **Use a self-hosted server** na página de login. Informe o endereço do seu servidor e uma chave de API do seu próprio painel. Seu servidor precisa de um endereço https público. As requisições e a chave de API passam pelo mcp.textbee.dev.
- **Servidor local**: conecta diretamente à sua instância, inclusive em uma rede privada.

Para o servidor local, defina a URL da sua instância:

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

O sufixo `/api/v1` é opcional e é adicionado automaticamente. Implantações em subcaminho, como `https://example.com/textbee`, também funcionam. Uma URL inválida gera um erro em vez de passar sem aviso para outro endereço, então um erro de digitação nunca envia sua chave para a API pública.

## Variáveis de ambiente

| Variável | Obrigatória | Padrão | Finalidade |
|---|---|---|---|
| `TEXTBEE_API_KEY` | sim | nenhum | Chave de API do painel do textbee |
| `TEXTBEE_BASE_URL` | não | `https://api.textbee.dev` | A URL da sua instância, quando você mesmo hospeda o textbee |
| `TEXTBEE_TIMEOUT_MS` | não | `30000` | Tempo limite por requisição, em milissegundos |

## Observações

- Sua chave fica na sua máquina: este servidor só se comunica com a API do textbee na URL base acima.
- Os envios contam para a cota do seu plano do textbee, e o servidor aplica os limites de envio do plano.
- Todos os diagnósticos vão para o stderr; o stdout é reservado ao protocolo MCP.

## Uso como biblioteca

O pacote também exporta as definições das ferramentas para uso em outro host MCP (é assim que o endpoint remoto hospedado as reutiliza):

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

As credenciais são resolvidas a cada chamada de ferramenta, então um host com vários clientes (multi-tenant) pode injetar uma chave diferente por requisição. Veja `credentialsFromAuthInfoExtra`.

Um host cujas chaves pertencem a apps conectados define `connectedApp: true`. As ferramentas que essas chaves não podem chamar (`create_bulk_job`, `start_bulk_job`, `resume_bulk_job` e `list_webhook_deliveries`, exportadas como `CONNECTED_APP_EXCLUDED_TOOLS`) ficam então de fora, e nenhuma descrição de ferramenta as menciona.

Um host pode adicionar cabeçalhos fixos a toda requisição para a API do textbee com `requestHeaders`. Eles nunca vêm da entrada das ferramentas e vão para a URL base que as credenciais indicarem, seja ela qual for, então fixe a URL base quando um cabeçalho levar um segredo. Os redirecionamentos só são seguidos para o mesmo host. Uma URL base http pode passar para https no mesmo host, nunca voltar para http. Assim, esses cabeçalhos e a chave de API nunca chegam a outro host.

Um host que permite que os usuários conectem os próprios servidores fornece um `fetch` próprio: toda requisição para a API do textbee passa por ele. Ele precisa limitar para onde se conecta e definir o próprio tempo limite. Com `selfHostedConnection: true`, as mensagens de erro se referem ao servidor do usuário.

## Suporte e privacidade

- Ajuda: https://textbee.dev/support ou support@textbee.dev
- Bugs e ideias: [Issues no GitHub](https://github.com/textbee/textbee-mcp/issues)
- [Política de privacidade](https://textbee.dev/privacy-policy)
- [Termos de serviço](https://textbee.dev/terms-of-service)

## Licença

MIT. Parte do projeto [textbee](https://github.com/textbee/textbee).
