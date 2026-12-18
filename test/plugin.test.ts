import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { staticCredentials } from '../src/credentials.js'
import { buildToolDefinitions } from '../src/tools.js'

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const HOSTED = 'https://mcp.textbee.dev/mcp'
const PLUGIN_MANIFESTS = [
  'plugin/.claude-plugin/plugin.json',
  'plugin/.codex-plugin/plugin.json',
  'plugin/.cursor-plugin/plugin.json',
]

describe('plugin files', () => {
  it('uses one name, version and description in every manifest', () => {
    const manifests = [...PLUGIN_MANIFESTS, 'gemini-extension.json'].map(json)
    const { version, description } = manifests[0]
    for (const manifest of manifests) {
      expect(manifest).toMatchObject({ name: 'textbee', version, description })
    }
  })

  it('points every app at the hosted server', () => {
    expect(json('plugin/.mcp.json').mcpServers).toEqual({ textbee: { type: 'http', url: HOSTED } })
    expect(json('plugin/mcp.json').mcpServers).toEqual({ textbee: { url: HOSTED } })
    expect(json('gemini-extension.json').mcpServers).toEqual({ textbee: { httpUrl: HOSTED } })
  })

  it('names files that exist', () => {
    const claude = json(PLUGIN_MANIFESTS[0]!)
    const codex = json(PLUGIN_MANIFESTS[1]!)
    const cursor = json(PLUGIN_MANIFESTS[2]!)
    const paths = [
      claude.icon,
      codex.skills,
      codex.mcpServers,
      codex.interface.logo,
      codex.interface.composerIcon,
      cursor.logo,
    ]
    for (const path of paths) expect(existsSync(join('plugin', path)), path).toBe(true)
    expect(json('.claude-plugin/marketplace.json').plugins[0].source).toBe('./plugin')
    expect(json('.cursor-plugin/marketplace.json').plugins[0].source).toBe('plugin')
    expect(json('.agents/plugins/marketplace.json').plugins[0].source.path).toBe('./plugin')
  })

  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const credentials = staticCredentials({
    apiKey: 'key',
    baseUrl: 'https://api.textbee.dev/api/v1',
    timeoutMs: 30_000,
  })
  const tools = buildToolDefinitions({ credentials, logger, connectedApp: true }).map((t) => t.name)

  it.each(readdirSync('plugin/skills'))('keeps the skill %s valid', (folder) => {
    const text = readFileSync(join('plugin/skills', folder, 'SKILL.md'), 'utf8')
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? ''
    expect(/^name: (.*)$/m.exec(front)?.[1]).toBe(folder)
    const description = /^description: (.*)$/m.exec(front)?.[1] ?? ''
    expect(description.length).toBeGreaterThan(20)
    expect(description.replace(/^"|"$/g, '').length).toBeLessThanOrEqual(160)
    // The hosted server leaves some tools out, so a skill must not name those.
    const named = text.match(/`[a-z]+(?:_[a-z]+)+`/g)?.map((name) => name.slice(1, -1)) ?? []
    const verbs = /^(?:send|get|list|create|update|delete|mark|wait|count|start|resume|pause|cancel)_/
    for (const name of named.filter((n) => verbs.test(n))) expect(tools, name).toContain(name)
  })
})
