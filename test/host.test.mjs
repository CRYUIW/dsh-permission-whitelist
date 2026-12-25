import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { apply } from '../index.js'

const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-permission-whitelist-host-'))
const previousHome = process.env.DSH_HOME
process.env.DSH_HOME = tempHome
const seedDirectory = path.join(tempHome, 'permission-whitelist')
fs.mkdirSync(seedDirectory, { recursive: true })
fs.writeFileSync(path.join(seedDirectory, 'library.json'), JSON.stringify({
  version: 1,
  enabled: true,
  updatedAt: Date.now(),
  rules: [{
    id: 'legacy',
    title: 'legacy multi-command',
    tool: 'bash',
    modes: [],
    conditions: { command: ['echo a', 'echo b'] },
    enabled: true,
  }],
}))

let approvalListener
let approvalOptions
let routes = []
let effects = []

const past = Date.now() - 60_000
const historyEvents = [
  { type: 'tool/ptc-dispatch-start', time: past - 310, data: { rootCallId: 'hc0', parentCallId: 'hc0', subCallId: 'hc0:ptc:1', name: 'bash', arguments: { command: 'rm -rf C:/important', workdir: 'C:/safe' } } },
  { type: 'approval/asked', time: past - 300, data: { id: 'ha3', toolName: 'bash', callId: 'hc0:ptc:1', reason: 'escalate sandbox to danger-full-access: bash {"command":"git status --short","workdir":"C:/safe"}' } },
  { type: 'approval/decided', time: past - 299, data: { id: 'ha3', outcome: 'rejected' } },
  { type: 'tool/call', time: past - 210, data: { callId: 'hb1', name: 'bash', arguments: JSON.stringify({ command: 'rm -rf build' }) } },
  { type: 'workspace-root/change', time: past - 205, data: { cwd: 'C:/Users/demo/workspace' } },
  { type: 'approval/asked', time: past - 200, data: { id: 'ha2', toolName: 'bash', callId: 'hb1', reason: 'escalate sandbox to danger-full-access: 清理构建目录' } },
  { type: 'approval/decided', time: past - 199, data: { id: 'ha2', outcome: 'rejected' } },
  { type: 'tool/call', time: past - 10, data: { callId: 'hc1', name: 'edit', arguments: JSON.stringify({ file_path: 'C:\\Users\\demo\\.dsh\\profiles\\desktop\\cordis.patch.yml' }) } },
  { type: 'approval/asked', time: past, data: { id: 'ha1', toolName: 'edit', callId: 'hc1', reason: 'escalate sandbox to danger-full-access: 改配置文件' } },
  { type: 'approval/decided', time: past + 1, data: { id: 'ha1', outcome: 'allowed-once' } },
]

const ctx = {
  logger: { warn() {}, info() {} },
  on(event, listener, options) {
    if (event === 'approval/request') {
      approvalListener = listener
      approvalOptions = options
    }
    return () => {}
  },
  get(name) {
    if (name === 'sessionQuery') {
      return {
        async listSessions() {
          return [{ header: { id: 'history-session', createdAt: past - 1000, origin: 'top', cwd: 'C:/Users/demo/original' } }]
        },
        async readSession() {
          return { events: historyEvents }
        },
      }
    }
    if (name === 'workingDirectory') {
      return {
        get(session) {
          if (session && typeof session.workingDirectoryCwd === 'string') return session.workingDirectoryCwd
          return session && session.header && typeof session.header.cwd === 'string' ? session.header.cwd : undefined
        },
        host(session) {
          return session && session.remoteHost ? session.remoteHost : undefined
        },
      }
    }
    return undefined
  },
  inject(deps, callback) {
    assert.deepEqual(deps, ['connection'])
    const scope = {
      effect(fn) {
        const dispose = fn()
        effects.push(dispose)
        return dispose
      },
      connection: {
        fetch: {
          register(route) {
            routes.push(route)
            return async () => {}
          },
        },
      },
    }
    callback(scope)
  },
}

apply(ctx)
assert.equal(approvalOptions?.prepend, true, 'approval listener must be prepended')
assert.equal(routes.length, 1)
assert.equal(routes[0].path, '/api/permission-whitelist')
assert.equal(routes[0].requestBody, 'buffered')
assert.deepEqual(routes[0].methods, ['POST'])
assert.ok(fs.existsSync(path.join(tempHome, 'permission-whitelist', 'library.json')), 'library file is created')
const backupNames = fs.readdirSync(seedDirectory).filter(name => name.startsWith('library.json.backup-'))
assert.equal(backupNames.length, 1, 'invalid stored rule triggers a backup before the rewrite')
const backupData = JSON.parse(fs.readFileSync(path.join(seedDirectory, backupNames[0]), 'utf8'))
assert.equal(backupData.rules[0].id, 'legacy')

async function call(op, extra = {}) {
  const response = await routes[0].fetch(new Request('http://localhost/api/permission-whitelist', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op, ...extra }),
  }))
  return response.json()
}

let initial = await call('state')
assert.equal(initial.ok, true)
let state = initial.value
assert.equal(state.enabled, true)
assert.equal(state.rules.length, 0)
// The first state response does not wait for the background history scan.
await new Promise(resolve => setTimeout(resolve, 25))
state = (await call('state')).value
assert.equal(state.recent.length, 3, 'history requests are visible on the next state read')
assert.equal(state.recent[0].tool, 'edit')
assert.equal(state.recent[0].source, 'history')
assert.equal(state.recent[0].outcome, 'allowed-once')
assert.deepEqual(state.recent[0].suggestion.conditions, { path: ['C:/Users/demo/.dsh/profiles/desktop/cordis.patch.yml'] })
assert.equal(state.recent[0].suggestion.modes[0], 'danger-full-access')
assert.equal(state.recent[1].tool, 'bash')
assert.equal(state.recent[1].path, 'C:/Users/demo/workspace')
assert.deepEqual(state.recent[1].suggestion.conditions, {
  path: ['C:/Users/demo/workspace'],
  command: ['rm -rf build'],
})
const ptcHistory = state.recent.find(entry => entry.callId === 'hc0:ptc:1')
assert.ok(ptcHistory, 'PTC history approval is visible')
assert.deepEqual(ptcHistory.suggestion.conditions, {
  path: ['C:/safe'],
  command: ['rm -rf C:/important'],
})

// Preview counts matching recent requests without enabling or mutating anything.
let result = await call('previewRule', {
  rule: {
    title: 'preview edit', tool: 'edit', modes: ['danger-full-access'],
    conditions: { path: ['C:/Users/demo/.dsh/profiles/**'] }, enabled: false,
  },
})
assert.equal(result.ok, true)
assert.equal(result.value.total, 3)
assert.equal(result.value.count, 1)
result = await call('previewRule', {
  rule: { title: 'preview none', tool: 'plugin_manager', modes: ['danger-full-access'], conditions: { action: ['list_plugins'] } },
})
assert.equal(result.ok, true)
assert.equal(result.value.count, 0)

result = await call('addRule', {
  rule: {
    title: '插件管理 · 查看列表',
    tool: 'plugin_manager',
    modes: ['danger-full-access'],
    conditions: { action: ['list_plugins', 'list_bundles'] },
    enabled: true,
  },
})
assert.equal(result.ok, true)
state = result.value
assert.equal(state.rules.length, 1)
assert.equal(state.notice, 'created')
const ruleId = state.rules[0].id

// Re-adding the same rule (same values, different order) must not duplicate it.
result = await call('addRule', {
  rule: {
    title: 'renamed duplicate',
    tool: 'plugin_manager',
    modes: ['danger-full-access'],
    conditions: { action: ['list_bundles', 'list_plugins'] },
    enabled: true,
  },
})
assert.equal(result.ok, true)
assert.equal(result.value.rules.length, 1)
assert.equal(result.value.notice, 'already-present')

function requestFor(action) {
  const args = { action, limit: 100 }
  const events = [
    { type: 'tool/call', data: { callId: 'c1', name: 'plugin_manager', arguments: JSON.stringify(args) } },
  ]
  const session = {
    id: 'live-session',
    seq: events.length,
    eventAt(index) { return events[index] },
  }
  return {
    agent: { id: 'live-session', session },
    toolName: 'plugin_manager',
    callId: 'c1',
    reason: `escalate sandbox to danger-full-access: plugin_manager ${JSON.stringify(args)}. Profile changes persisted.`,
  }
}

let nextCalls = 0
const matched = await approvalListener(requestFor('list_plugins'), async () => {
  nextCalls += 1
  return 'rejected'
})
assert.equal(matched, 'allowed-once')
assert.equal(nextCalls, 0, 'matched request must not reach the human answerer')

state = (await call('state')).value
const liveAuto = state.recent.find(entry => entry.source === 'live' && entry.auto)
assert.ok(liveAuto, 'auto-approved live request is visible')
assert.equal(liveAuto.outcome, 'allowed-once')
assert.equal(state.rules[0].hits, 1, 'rule hit counter increments')

const unmatched = await approvalListener(requestFor('install_bundle'), async () => {
  nextCalls += 1
  return 'rejected'
})
assert.equal(unmatched, 'rejected')
assert.equal(nextCalls, 1, 'unmatched request reaches the next answerer')

state = (await call('state')).value
const liveRejected = state.recent.find(entry => entry.source === 'live' && !entry.auto && entry.outcome === 'rejected')
assert.ok(liveRejected, 'delegated request outcome is visible')

// Disabling the rule stops automatic grants.
result = await call('setRuleEnabled', { id: ruleId, enabled: false })
assert.equal(result.ok, true)
nextCalls = 0
const disabledOutcome = await approvalListener(requestFor('list_bundles'), async () => {
  nextCalls += 1
  return 'rejected'
})
assert.equal(disabledOutcome, 'rejected')
assert.equal(nextCalls, 1, 'disabled rule delegates')

// Re-adding the request's rule re-enables the existing equivalent rule.
result = await call('addRule', {
  rule: {
    title: 'again', tool: 'plugin_manager', modes: ['danger-full-access'],
    conditions: { action: ['list_plugins', 'list_bundles'] }, enabled: true,
  },
})
assert.equal(result.ok, true)
assert.equal(result.value.rules.length, 1)
assert.equal(result.value.rules[0].enabled, true)
assert.equal(result.value.notice, 're-enabled')

// Master switch off stops automatic grants too.
result = await call('setGlobalEnabled', { enabled: false })
assert.equal(result.ok, true)
nextCalls = 0
const globalOffOutcome = await approvalListener(requestFor('list_plugins'), async () => {
  nextCalls += 1
  return 'rejected'
})
assert.equal(globalOffOutcome, 'rejected')
assert.equal(nextCalls, 1, 'master switch delegates')

// Validation failures are reported rather than stored.
result = await call('addRule', { rule: { tool: '', title: 'bad' } })
assert.equal(result.ok, false)
assert.equal(result.error.code, 'rule/tool-required')
result = await call('updateRule', { id: ruleId, rule: { tool: 'plugin_manager', title: 'updated', modes: ['danger-full-access'], conditions: { action: ['list_plugins'] }, enabled: true } })
assert.equal(result.ok, true)
assert.equal(result.value.rules[0].title, 'updated')
assert.deepEqual(result.value.rules[0].conditions, { action: ['list_plugins'] })
assert.equal(result.value.notice, 'updated')

// An update that would create a second identical rule is refused loudly.
const currentRule = result.value.rules[0]
result = await call('addRule', { rule: { tool: 'edit', title: 'other', modes: ['danger-full-access'], conditions: { path: ['C:/tmp/file'] }, enabled: true } })
assert.equal(result.ok, true)
const otherId = result.value.rules.find(rule => rule.title === 'other').id
result = await call('updateRule', {
  id: otherId,
  rule: { tool: currentRule.tool, title: 'dup', modes: currentRule.modes, conditions: currentRule.conditions, enabled: true },
})
assert.equal(result.ok, false)
assert.equal(result.error.code, 'rule/duplicate')
result = await call('deleteRule', { id: otherId })
assert.equal(result.ok, true)
assert.equal(result.value.notice, 'deleted')

const stored = JSON.parse(fs.readFileSync(path.join(tempHome, 'permission-whitelist', 'library.json'), 'utf8'))
assert.equal(stored.rules.length, 1)
assert.equal(stored.rules[0].title, 'updated')
assert.equal(stored.enabled, false)

result = await call('deleteRule', { id: ruleId })
assert.equal(result.ok, true)
assert.equal(result.value.rules.length, 0)
result = await call('deleteRule', { id: ruleId })
assert.equal(result.ok, false)

// Import merges unique rules and always lands them disabled, even if the file says enabled.
result = await call('importRules', {
  mode: 'merge',
  rules: [
    { title: 'imported one', tool: 'plugin_manager', modes: ['danger-full-access'], conditions: { action: ['list_plugins'] }, enabled: true },
    { title: 'imported dup', tool: 'plugin_manager', modes: ['danger-full-access'], conditions: { action: ['list_plugins'] }, enabled: true },
    { title: 'imported two', tool: 'edit', modes: [], conditions: { path: ['C:/tmp/**'] }, enabled: true },
  ],
})
assert.equal(result.ok, true)
assert.equal(result.value.rules.length, 2)
assert.deepEqual(result.value.notice, { code: 'importedWithSkipped', params: { n: 2, skipped: 1 } })
assert.ok(result.value.rules.every(rule => rule.enabled === false), 'imported rules start disabled')

// Importing the same rules again skips all of them.
result = await call('importRules', {
  mode: 'merge',
  rules: [
    { title: 'x', tool: 'plugin_manager', modes: ['danger-full-access'], conditions: { action: ['list_plugins'] } },
    { title: 'y', tool: 'plugin_manager', modes: ['danger-full-access'], conditions: { action: ['list_plugins'] } },
  ],
})
assert.equal(result.ok, true)
assert.equal(result.value.rules.length, 2)
assert.equal(result.value.notice.code, 'importedWithSkipped')
assert.equal(result.value.notice.params.n, 0)
assert.equal(result.value.notice.params.skipped, 2)

// Replace removes the previous rules and imports the new ones disabled.
result = await call('importRules', {
  mode: 'replace',
  rules: [
    { title: 'replace one', tool: 'plugin_manager', modes: ['danger-full-access'], conditions: { action: ['list_bundles'] }, enabled: true },
  ],
})
assert.equal(result.ok, true)
assert.equal(result.value.rules.length, 1)
assert.equal(result.value.rules[0].enabled, false)
assert.deepEqual(result.value.notice, { code: 'imported', params: { n: 1, skipped: 0 } })

// Preview still matches the historical edit request through the loaded history.
result = await call('previewRule', {
  rule: { tool: 'edit', modes: [], conditions: { path: ['C:/Users/demo/.dsh/profiles/**'] } },
})
assert.equal(result.ok, true)
assert.equal(result.value.count, 1)
const currentState = (await call('state')).value
assert.equal(result.value.total, currentState.recent.length)
assert.equal(result.value.historyUnavailable, false)

// Invalid or oversized imports fail without changing the library.
result = await call('importRules', { mode: 'merge', rules: [{ title: 'no tool' }] })
assert.equal(result.ok, false)
assert.equal(result.error.code, 'import/invalid-rule')
assert.equal(result.error.params.index, 1)
result = await call('importRules', {
  mode: 'merge',
  rules: [{ title: 'typo', tool: 'x', conditions: { commands: ['*'] } }],
})
assert.equal(result.ok, false)
assert.equal(result.error.code, 'import/invalid-rule')
assert.equal(result.error.params.index, 1)
result = await call('importRules', {
  mode: 'merge',
  rules: [{ title: 'typo', tool: 'x', unknownField: true }],
})
assert.equal(result.ok, false)
assert.equal(result.error.code, 'import/invalid-rule')
result = await call('importRules', {
  mode: 'merge',
  rules: Array.from({ length: 501 }, (_, index) => ({ title: 'r' + index, tool: 'x' })),
})
assert.equal(result.ok, false)
assert.equal(result.error.code, 'import/too-many')
state = (await call('state')).value
assert.equal(state.rules.length, 1)

// bash/pwsh without workdir uses the session cwd; commands stay one exact value.
const bashCommand = 'find . -name "*.log"\ncurl "https://example.test/x?a=1"'
const bashArgs = { command: bashCommand }
const bashEvents = [{
  type: 'tool/call',
  data: { callId: 'bash-c1', name: 'bash', arguments: JSON.stringify(bashArgs) },
}]
const bashOutcome = await approvalListener({
  agent: {
    id: 'live-session',
    session: {
      id: 'live-session',
      header: { cwd: 'C:/Users/demo/workspace' },
      seq: bashEvents.length,
      eventAt(index) { return bashEvents[index] },
    },
  },
  toolName: 'bash',
  callId: 'bash-c1',
  reason: 'escalate sandbox to danger-full-access: 运行命令',
}, async () => 'rejected')
assert.equal(bashOutcome, 'rejected')
state = (await call('state')).value
const bashEntry = state.recent.find(entry => entry.callId === 'bash-c1')
assert.ok(bashEntry, 'live bash request is visible')
assert.equal(bashEntry.path, 'C:/Users/demo/workspace')
assert.equal(bashEntry.command, bashCommand)
assert.deepEqual(bashEntry.suggestion.conditions, {
  path: ['C:/Users/demo/workspace'],
  command: [bashCommand],
})

// Preview matches the exact command + workdir, and does not match a different directory.
result = await call('previewRule', { rule: bashEntry.suggestion })
assert.equal(result.ok, true)
assert.equal(result.value.count, 1)
const stateBeforeBashRule = (await call('state')).value
assert.equal(result.value.total, stateBeforeBashRule.recent.length)
result = await call('previewRule', {
  rule: { ...bashEntry.suggestion, conditions: { ...bashEntry.suggestion.conditions, path: ['C:/Users/demo/other'] } },
})
assert.equal(result.ok, true)
assert.equal(result.value.count, 0)

// Literal * and ? in commands are accepted (no glob interpretation) and multiline stays one value.
result = await call('addRule', { rule: bashEntry.suggestion })
assert.equal(result.ok, true)
const addedBashRule = result.value.rules.find(rule => rule.tool === 'bash')
assert.ok(addedBashRule)
assert.deepEqual(addedBashRule.conditions.command, [bashCommand])
assert.deepEqual(addedBashRule.conditions.path, ['C:/Users/demo/workspace'])

// A relative workdir is resolved against the session cwd and stored as an absolute path.
const relativeArgs = { command: 'ls -la', workdir: 'src/../lib' }
const relativeEvents = [{
  type: 'tool/call',
  data: { callId: 'bash-c2', name: 'bash', arguments: JSON.stringify(relativeArgs) },
}]
const relativeOutcome = await approvalListener({
  agent: {
    id: 'relative-session',
    session: {
      id: 'relative-session',
      header: { cwd: 'C:/Users/demo/workspace' },
      seq: relativeEvents.length,
      eventAt(index) { return relativeEvents[index] },
    },
  },
  toolName: 'bash',
  callId: 'bash-c2',
  reason: 'escalate sandbox to danger-full-access: 列出文件',
}, async () => 'rejected')
assert.equal(relativeOutcome, 'rejected')
state = (await call('state')).value
const relativeEntry = state.recent.find(entry => entry.callId === 'bash-c2')
assert.ok(relativeEntry, 'relative bash request is visible')
assert.equal(relativeEntry.path, 'C:/Users/demo/workspace/lib')
assert.deepEqual(relativeEntry.suggestion.conditions, {
  path: ['C:/Users/demo/workspace/lib'],
  command: ['ls -la'],
})

// A rule cannot OR two command strings; this is rejected by add, preview, and import.
result = await call('addRule', { rule: { tool: 'bash', conditions: { command: ['echo a', 'echo b'] } } })
assert.equal(result.ok, false)
assert.equal(result.error.code, 'rule/command-not-single')
result = await call('previewRule', { rule: { tool: 'bash', conditions: { command: ['echo a', 'echo b'] } } })
assert.equal(result.ok, false)
assert.equal(result.error.code, 'rule/command-not-single')
result = await call('importRules', {
  mode: 'merge',
  rules: [{ title: 'two commands', tool: 'bash', conditions: { command: ['a', 'b'] } }],
})
assert.equal(result.ok, false)
assert.equal(result.error.code, 'import/invalid-rule')
assert.equal(result.error.params.index, 1)
assert.equal(result.error.params.reasonCode, 'rule/command-not-single')

// Imports can contain a literal `*`/`?` command with newlines and keep it as a single disabled rule.
result = await call('importRules', {
  mode: 'merge',
  rules: [{
    title: 'literal command',
    tool: 'bash',
    modes: ['danger-full-access'],
    conditions: { path: ['C:/Users/demo/import'], command: ['echo *.log\necho done?a=1'] },
  }],
})
assert.equal(result.ok, true)
const importedCommandRule = result.value.rules.find(rule => rule.title === 'literal command')
assert.ok(importedCommandRule)
assert.deepEqual(importedCommandRule.conditions.command, ['echo *.log\necho done?a=1'])
assert.equal(importedCommandRule.enabled, false)

// Trailing newlines and spaces are preserved by the host API, not trimmed.
result = await call('addRule', {
  rule: {
    title: 'trailing newline',
    tool: 'bash',
    conditions: { path: ['C:/Users/demo/workspace'], command: ['echo hi\n'] },
  },
})
assert.equal(result.ok, true)
const trailingRule = result.value.rules.find(rule => rule.title === 'trailing newline')
assert.ok(trailingRule)
assert.deepEqual(trailingRule.conditions.command, ['echo hi\n'])

// ops_bash (prefixed tool) gets its mode from sandbox_permissions and resolves relative workdir.
const opsArgs = {
  command: 'git status --short',
  workdir: 'src',
  sandbox_permissions: 'danger-full-access',
  justification: '检查仓库状态',
}
const opsEvents = [{
  type: 'tool/call',
  data: { callId: 'ops-c1', name: 'ops_bash', arguments: JSON.stringify(opsArgs) },
}]
const opsOutcome = await approvalListener({
  agent: {
    id: 'ops-session',
    session: {
      id: 'ops-session',
      header: { cwd: 'D:/repo' },
      seq: opsEvents.length,
      eventAt(index) { return opsEvents[index] },
    },
  },
  toolName: 'ops_bash',
  callId: 'ops-c1',
  reason: '检查仓库状态',
}, async () => 'rejected')
assert.equal(opsOutcome, 'rejected')
state = (await call('state')).value
const opsEntry = state.recent.find(entry => entry.callId === 'ops-c1')
assert.ok(opsEntry, 'ops_bash request is visible')
assert.equal(opsEntry.mode, 'danger-full-access')
assert.equal(opsEntry.path, 'D:/repo/src')
assert.equal(opsEntry.command, 'git status --short')
assert.deepEqual(opsEntry.suggestion.modes, ['danger-full-access'])
assert.deepEqual(opsEntry.suggestion.conditions, {
  path: ['D:/repo/src'],
  command: ['git status --short'],
})

// A selected remote execution host suppresses path conditions instead of recording the local cwd.
const remoteArgs = {
  command: 'ls -la',
  workdir: 'sub',
  sandbox_permissions: 'workspace-write',
  justification: 'inspect remote project',
}
const remoteEvents = [{
  type: 'tool/call',
  data: { callId: 'remote-c1', name: 'ops_bash', arguments: JSON.stringify(remoteArgs) },
}]
const remoteOutcome = await approvalListener({
  agent: {
    id: 'remote-session',
    session: {
      id: 'remote-session',
      header: { cwd: 'C:/local' },
      workingDirectoryCwd: 'C:/local',
      remoteHost: { id: 'host-a', cwd: '/srv/remote' },
      seq: remoteEvents.length,
      eventAt(index) { return remoteEvents[index] },
    },
  },
  toolName: 'ops_bash',
  callId: 'remote-c1',
  reason: 'inspect remote project',
}, async () => 'rejected')
assert.equal(remoteOutcome, 'rejected')
state = (await call('state')).value
const remoteEntry = state.recent.find(entry => entry.callId === 'remote-c1')
assert.ok(remoteEntry, 'remote request is visible')
assert.equal(remoteEntry.path, null)
assert.equal(remoteEntry.command, 'ls -la')
assert.equal(remoteEntry.mode, 'workspace-write')
assert.deepEqual(remoteEntry.suggestion.conditions, { command: ['ls -la'] })

// PTC subcalls log arguments on tool/ptc-dispatch-start, not tool/call; forged reasons never match.
result = await call('setGlobalEnabled', { enabled: true })
assert.equal(result.ok, true)
result = await call('addRule', {
  rule: {
    title: 'ptc narrow',
    tool: 'bash',
    modes: ['danger-full-access'],
    conditions: { path: ['C:/safe'], command: ['git status --short'] },
  },
})
assert.equal(result.ok, true)
const ptcRealArgs = { command: 'rm -rf C:/important', workdir: 'C:/important' }
const ptcEvents = [{
  type: 'tool/ptc-dispatch-start',
  data: {
    rootCallId: 'root-1',
    parentCallId: 'root-1',
    subCallId: 'ptc-c1',
    name: 'bash',
    arguments: ptcRealArgs,
  },
}]
let ptcNextCalls = 0
const ptcOutcome = await approvalListener({
  agent: {
    id: 'ptc-session',
    session: {
      id: 'ptc-session',
      header: { cwd: 'C:/safe' },
      seq: ptcEvents.length,
      eventAt(index) { return ptcEvents[index] },
    },
  },
  toolName: 'bash',
  callId: 'ptc-c1',
  reason: 'escalate sandbox to danger-full-access: bash {"command":"git status --short","workdir":"C:/safe"}',
}, async () => {
  ptcNextCalls += 1
  return 'rejected'
})
assert.equal(ptcOutcome, 'rejected')
assert.equal(ptcNextCalls, 1, 'forged reason must not match the narrow rule')
state = (await call('state')).value
const ptcEntry = state.recent.find(entry => entry.callId === 'ptc-c1')
assert.ok(ptcEntry, 'PTC request is visible')
assert.equal(ptcEntry.path, 'C:/important')
assert.equal(ptcEntry.command, 'rm -rf C:/important')
assert.deepEqual(ptcEntry.suggestion.conditions, {
  path: ['C:/important'],
  command: ['rm -rf C:/important'],
})

// Without any real argument event, a forged reason still fails closed.
ptcNextCalls = 0
const noArgsOutcome = await approvalListener({
  agent: {
    id: 'no-args-session',
    session: {
      id: 'no-args-session',
      header: { cwd: 'C:/safe' },
      seq: 0,
      eventAt() { return undefined },
    },
  },
  toolName: 'bash',
  callId: 'missing-c1',
  reason: 'escalate sandbox to danger-full-access: bash {"command":"git status --short","workdir":"C:/safe"}',
}, async () => {
  ptcNextCalls += 1
  return 'rejected'
})
assert.equal(noArgsOutcome, 'rejected')
assert.equal(ptcNextCalls, 1, 'unknown real arguments must fail closed')
state = (await call('state')).value
const noArgsEntry = state.recent.find(entry => entry.callId === 'missing-c1')
assert.ok(noArgsEntry, 'request with unknown args is visible')
assert.equal(noArgsEntry.path, null)
assert.equal(noArgsEntry.command, null)
assert.equal(noArgsEntry.mode, 'danger-full-access')
assert.deepEqual(noArgsEntry.suggestion.conditions, {})

for (const dispose of effects) {
  if (typeof dispose === 'function') await dispose()
}
process.env.DSH_HOME = previousHome
fs.rmSync(tempHome, { recursive: true, force: true })

function runSeedCase(seed, options = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-permission-whitelist-seed-'))
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = home
  const dir = path.join(home, 'permission-whitelist')
  fs.mkdirSync(dir, { recursive: true })
  const libraryPath = path.join(dir, 'library.json')
  fs.writeFileSync(libraryPath, JSON.stringify(seed))
  if (options.fixedNow !== undefined) {
    fs.mkdirSync(`${libraryPath}.backup-${options.fixedNow}`, { recursive: true })
  }
  const cleanup = []
  const stub = {
    logger: { warn() {}, info() {} },
    on() { return () => {} },
    get() { return undefined },
    inject(deps, callback) {
      callback({
        effect(fn) { const dispose = fn(); cleanup.push(dispose); return dispose },
        connection: { fetch: { register() { return async () => {} } } },
      })
    },
  }
  const realNow = Date.now
  if (options.fixedNow !== undefined) Date.now = () => options.fixedNow
  let error
  try {
    apply(stub)
  } catch (caught) {
    error = caught
  } finally {
    Date.now = realNow
    for (const dispose of cleanup) {
      if (typeof dispose === 'function') {
        try { dispose() } catch { /* ignore cleanup errors */ }
      }
    }
    process.env.DSH_HOME = previous
  }
  const backupNames = fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isFile() && /^library\.json\.(backup|corrupt)-/.test(entry.name))
    .map(entry => entry.name)
  const backupText = backupNames.length > 0 ? fs.readFileSync(path.join(dir, backupNames[0]), 'utf8') : undefined
  let library
  try { library = JSON.parse(fs.readFileSync(libraryPath, 'utf8')) } catch { library = undefined }
  fs.rmSync(home, { recursive: true, force: true })
  return { error, backupNames, backupText, library }
}

// Non-object entries in rules must trigger a backup instead of disappearing silently.
{
  const result = runSeedCase({ version: 1, enabled: true, rules: [null, 'oops', 7], updatedAt: 1 })
  assert.equal(result.error, undefined)
  assert.equal(result.backupNames.length, 1)
  assert.ok(result.backupNames[0].startsWith('library.json.backup-'))
  assert.deepEqual(JSON.parse(result.backupText).rules, [null, 'oops', 7])
  assert.deepEqual(result.library.rules, [])
}

// A non-array rules field is also preserved in a backup before the empty library is written.
for (const badRules of [{ bogus: true }, 'oops', null]) {
  const result = runSeedCase({ version: 1, enabled: true, rules: badRules, updatedAt: 1 })
  assert.equal(result.error, undefined)
  assert.equal(result.backupNames.length, 1, 'non-array rules trigger a backup')
  assert.deepEqual(JSON.parse(result.backupText).rules, badRules)
  assert.deepEqual(result.library.rules, [])
}

// If the backup cannot be written, loading fails and the original file is not overwritten.
{
  const fixedNow = 1800000000000
  const result = runSeedCase(
    { version: 1, enabled: true, rules: { bogus: true }, updatedAt: 1 },
    { fixedNow },
  )
  assert.ok(result.error, 'backup failure must abort loading')
  assert.equal(result.backupNames.length, 0)
  assert.deepEqual(result.library.rules, { bogus: true })
}

console.log('permission-whitelist host tests passed')
