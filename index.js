/**
 * Permission whitelist — Host half.
 *
 * Keeps a user-reviewed rule library in `$DSH_HOME/permission-whitelist/library.json`
 * and answers matching `approval/request` waterfalls with `allowed-once`.
 * The approval service still writes its normal asked/decided audit pair, so
 * every automatic grant is visible in the session log.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

import {
  SANDBOX_MODES,
  describeApproval,
  findMatchingRule,
  matchRule,
  rulesEquivalent,
  sanitizeRuleInput,
  suggestRule,
} from './lib/core.js'

const PLUGIN_NAME = 'permission-whitelist'
const API_PATH = '/api/permission-whitelist'
const MAX_LIVE_RECENT = 120
const MAX_VIEW_RECENT = 120
const HISTORY_SESSION_LIMIT = 12
const HISTORY_ITEM_LIMIT = 80
const IMPORT_RULE_FIELDS = new Set(['title', 'tool', 'modes', 'conditions', 'enabled'])
const IMPORT_CONDITION_FIELDS = new Set(['action', 'path', 'target', 'command'])

export const name = PLUGIN_NAME

function errorMessage(error) {
  return error && typeof error.message === 'string' && error.message.length > 0
    ? error.message
    : String(error)
}

function failure(code, message, params) {
  const error = new Error(message)
  error.code = code
  if (params && typeof params === 'object') error.params = params
  return error
}

function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

function jsonResponse(payload) {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

export function apply(ctx) {
  const logger = ctx.logger
  function log(level, message) {
    try {
      if (logger && typeof logger[level] === 'function') {
        logger[level](`${PLUGIN_NAME}: ${message}`)
        return
      }
    } catch { /* logging must never break the plugin */ }
    try { console[level === 'warn' || level === 'error' ? level : 'log'](`[${PLUGIN_NAME}] ${message}`) } catch { /* noop */ }
  }

  const dataDirectory = join(dshHome(), PLUGIN_NAME)
  const libraryFile = join(dataDirectory, 'library.json')
  const startedAt = Date.now()

  /* ------------------------------------------------------------------ store */

  function persist() {
    mkdirSync(dataDirectory, { recursive: true })
    const text = JSON.stringify(library, null, 2) + '\n'
    const temporary = `${libraryFile}.${process.pid}.tmp`
    writeFileSync(temporary, text, 'utf8')
    try {
      renameSync(temporary, libraryFile)
    } catch {
      try {
        writeFileSync(libraryFile, text, 'utf8')
      } finally {
        try { unlinkSync(temporary) } catch { /* noop */ }
      }
    }
  }

  /** Move the current library aside before any lossy rewrite; fail closed if that is impossible. */
  function preserveLibraryFile(kind, detail) {
    const backupFile = `${libraryFile}.${kind}-${Date.now()}`
    try {
      renameSync(libraryFile, backupFile)
    } catch (error) {
      throw new Error(`${PLUGIN_NAME}: refusing to overwrite ${libraryFile} because it could not be backed up (${detail}): ${errorMessage(error)}`)
    }
    log('warn', `${detail}; the original library was kept at ${backupFile}`)
    return backupFile
  }

  function loadLibrary() {
    const fallback = { version: 1, enabled: true, rules: [], updatedAt: Date.now() }
    let raw = fallback
    if (existsSync(libraryFile)) {
      let parsed
      let parseError
      try {
        parsed = JSON.parse(readFileSync(libraryFile, 'utf8'))
      } catch (error) {
        parseError = error
      }
      if (parseError) {
        preserveLibraryFile('corrupt', `library file was unreadable: ${errorMessage(parseError)}`)
        raw = fallback
      } else if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        preserveLibraryFile('corrupt', 'library file did not contain a library object')
        raw = fallback
      } else {
        raw = parsed
      }
    }
    const loaded = {
      version: 1,
      enabled: raw.enabled !== false,
      rules: [],
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    }
    let droppedRules = 0
    if (Array.isArray(raw.rules)) {
      for (const entry of raw.rules) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          droppedRules += 1
          log('warn', 'ignored a non-object entry in stored rules')
          continue
        }
        const normalized = sanitizeRuleInput(entry, { homeDir: homedir() })
        if (!normalized.ok) {
          droppedRules += 1
          log('warn', `ignored invalid stored rule: ${normalized.error.message}`)
          continue
        }
        const now = Date.now()
        loaded.rules.push({
          id: typeof entry.id === 'string' && entry.id.length > 0 ? entry.id : randomUUID(),
          ...normalized.rule,
          hits: typeof entry.hits === 'number' && Number.isFinite(entry.hits) ? Math.max(0, Math.floor(entry.hits)) : 0,
          lastHitAt: typeof entry.lastHitAt === 'number' ? entry.lastHitAt : null,
          createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : now,
          updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : now,
        })
      }
    } else if (raw.rules !== undefined) {
      droppedRules += 1
      log('warn', 'ignored a non-array stored rules field')
    }
    if (droppedRules > 0) {
      preserveLibraryFile('backup', `${droppedRules} invalid stored rule(s) or rule entries were dropped`)
    }
    return loaded
  }

  const library = loadLibrary()
  try { persist() } catch (error) { log('warn', `cannot persist library yet: ${errorMessage(error)}`) }

  /* ---------------------------------------------------------- approval flow */

  const liveEntries = []
  let liveSequence = 0

  function parseToolArguments(value) {
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
    if (typeof value !== 'string') return undefined
    try {
      const parsed = JSON.parse(value)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined
    } catch {
      return undefined
    }
  }

  function toolCallArguments(session, callId, toolName) {
    if (!session || callId === undefined) return undefined
    const wantedCall = String(callId)
    let scanned = 0
    try {
      for (let index = session.seq - 1; index >= 0 && scanned < 4000; index -= 1, scanned += 1) {
        const event = session.eventAt(index)
        if (!event) continue
        if (event.type === 'tool/call' && event.data
          && event.data.name === toolName && String(event.data.callId) === wantedCall) {
          return parseToolArguments(event.data.arguments)
        }
        if ((event.type === 'tool/ptc-dispatch-start' || event.type === 'tool/ptc-dispatch') && event.data
          && event.data.name === toolName && String(event.data.subCallId) === wantedCall) {
          return parseToolArguments(event.data.arguments)
        }
        if (event.type === 'turn/start' && scanned > 0) break
      }
    } catch { /* missing real arguments stay unknown (fail closed) */ }
    return undefined
  }

  function sessionDirectoryContext(session) {
    if (!session) return { cwd: undefined, remote: false }
    try {
      const workingDirectory = ctx.get('workingDirectory')
      if (workingDirectory && typeof workingDirectory.host === 'function') {
        const remote = workingDirectory.host(session)
        if (remote) return { cwd: undefined, remote: true }
      }
      if (workingDirectory && typeof workingDirectory.get === 'function') {
        const current = workingDirectory.get(session)
        if (typeof current === 'string' && current.length > 0) return { cwd: current, remote: false }
      }
    } catch { /* fall back to the session header below */ }
    const header = session.header
    if (header && typeof header.cwd === 'string' && header.cwd.length > 0) return { cwd: header.cwd, remote: false }
    return { cwd: undefined, remote: false }
  }

  function liveEntry(request) {
    const session = request && request.agent && request.agent.session
    const directory = sessionDirectoryContext(session)
    const args = toolCallArguments(session, request && request.callId, request && request.toolName)
    const info = describeApproval({
      toolName: request && request.toolName,
      reason: request && request.reason,
      args: args || {},
      argsKnown: args !== undefined,
      sessionCwd: directory.cwd,
      remoteHost: directory.remote,
      homeDir: homedir(),
    })
    liveSequence += 1
    return {
      key: `live:${Date.now()}:${liveSequence}`,
      source: 'live',
      time: Date.now(),
      sessionId: session && session.id !== undefined ? String(session.id) : undefined,
      callId: request && request.callId !== undefined ? String(request.callId) : undefined,
      info,
      reason: request && request.reason,
      displayReason: request && request.displayReason,
      outcome: 'pending',
      auto: false,
      ruleId: undefined,
      ruleTitle: undefined,
    }
  }

  ctx.on('approval/request', async (request, next) => {
    const entry = liveEntry(request)
    liveEntries.unshift(entry)
    if (liveEntries.length > MAX_LIVE_RECENT) liveEntries.length = MAX_LIVE_RECENT

    const rule = library.enabled ? findMatchingRule(library.rules, entry.info) : undefined
    if (rule) {
      const now = Date.now()
      entry.outcome = 'allowed-once'
      entry.auto = true
      entry.ruleId = rule.id
      entry.ruleTitle = rule.title
      entry.decidedAt = now
      rule.hits = (typeof rule.hits === 'number' ? rule.hits : 0) + 1
      rule.lastHitAt = now
      library.updatedAt = now
      try { persist() } catch (error) { log('warn', `could not record a rule hit: ${errorMessage(error)}`) }
      return 'allowed-once'
    }

    try {
      const outcome = await next()
      entry.outcome = outcome
      entry.decidedAt = Date.now()
      return outcome
    } catch (error) {
      entry.outcome = 'unavailable'
      entry.decidedAt = Date.now()
      log('warn', `approval answerer failed: ${errorMessage(error)}`)
      return 'unavailable'
    }
  }, { prepend: true })

  /* ----------------------------------------------------------- history scan */

  const history = {
    items: [],
    loadedAt: 0,
    loaded: false,
    loading: undefined,
    error: null,
    unavailable: false,
    scannedSessions: 0,
  }

  async function scanHistory() {
    const query = ctx.get('sessionQuery')
    if (!query || typeof query.listSessions !== 'function' || typeof query.readSession !== 'function') {
      return { items: [], scannedSessions: 0, unavailable: true }
    }
    const records = await query.listSessions()
    const selected = []
    for (const record of records || []) {
      const header = record && record.header
      if (!header) continue
      if (header.origin === 'subagent') continue
      selected.push(record)
      if (selected.length >= HISTORY_SESSION_LIMIT) break
    }
    const items = []
    for (const record of selected) {
      const sessionId = record.header.id
      let snapshot
      try {
        snapshot = await query.readSession(sessionId)
      } catch {
        continue
      }
      const events = snapshot && Array.isArray(snapshot.events) ? snapshot.events : []
      const calls = new Map()
      const decisions = new Map()
      const approvals = []
      let sessionCwd = typeof record.header.cwd === 'string' && record.header.cwd.length > 0 ? record.header.cwd : undefined
      let remoteHost = false
      for (const event of events) {
        if (!event || typeof event !== 'object') continue
        if (event.type === 'workspace-root/change' && event.data && typeof event.data.cwd === 'string' && event.data.cwd.length > 0) {
          sessionCwd = event.data.cwd
          remoteHost = Boolean(event.data.host)
        } else if (event.type === 'tool/call' && event.data && event.data.callId !== undefined) {
          calls.set(String(event.data.callId), event.data.arguments)
        } else if ((event.type === 'tool/ptc-dispatch-start' || event.type === 'tool/ptc-dispatch')
          && event.data && event.data.subCallId !== undefined) {
          calls.set(String(event.data.subCallId), event.data.arguments)
        } else if (event.type === 'approval/decided' && event.data && event.data.id !== undefined) {
          decisions.set(String(event.data.id), event.data.outcome)
        } else if (event.type === 'approval/asked' && event.data) {
          if (typeof event.time === 'number' && event.time >= startedAt) continue
          approvals.push({
            data: event.data,
            time: typeof event.time === 'number' ? event.time : 0,
            sessionCwd,
            remoteHost,
          })
        }
      }
      for (const approval of approvals) {
        const data = approval.data
        const call = data.callId !== undefined ? calls.get(String(data.callId)) : undefined
        const parsedArgs = parseToolArguments(call)
        const args = parsedArgs || {}
        items.push({
          key: `history:${String(sessionId)}:${String(data.id)}`,
          source: 'history',
          time: approval.time,
          sessionId: String(sessionId),
          callId: data.callId !== undefined ? String(data.callId) : undefined,
          info: describeApproval({
            toolName: data.toolName,
            reason: data.reason,
            args,
            argsKnown: parsedArgs !== undefined,
            sessionCwd: approval.sessionCwd,
            remoteHost: approval.remoteHost,
            homeDir: homedir(),
          }),
          reason: data.reason,
          displayReason: undefined,
          outcome: data.id !== undefined ? decisions.get(String(data.id)) : undefined,
          auto: false,
          ruleId: undefined,
          ruleTitle: undefined,
        })
      }
    }
    items.sort((left, right) => (right.time || 0) - (left.time || 0))
    return {
      items: items.slice(0, HISTORY_ITEM_LIMIT),
      scannedSessions: selected.length,
      unavailable: false,
    }
  }

  function ensureHistory(force = false) {
    if (history.loading) return history.loading
    if (!force && history.loaded) return Promise.resolve()
    history.loading = scanHistory().then((result) => {
      history.items = result.items
      history.loadedAt = Date.now()
      history.loaded = true
      history.error = null
      history.unavailable = result.unavailable === true
      history.scannedSessions = result.scannedSessions
      history.loading = undefined
    }, (error) => {
      history.loaded = true
      history.loadedAt = Date.now()
      history.error = errorMessage(error)
      history.loading = undefined
      log('warn', `history scan failed: ${errorMessage(error)}`)
    })
    return history.loading
  }

  /* --------------------------------------------------------------- state API */

  function publicRequest(entry) {
    const info = entry.info || {}
    const covered = findMatchingRule(library.rules, info)
    return {
      key: entry.key,
      source: entry.source,
      time: entry.time,
      tool: info.tool,
      mode: info.mode || null,
      action: info.action || null,
      path: info.path || null,
      target: info.target || null,
      command: info.command || null,
      justification: info.justification || null,
      reason: entry.reason || null,
      displayReason: entry.displayReason || null,
      sessionId: entry.sessionId || null,
      callId: entry.callId || null,
      outcome: entry.outcome || null,
      auto: entry.auto === true,
      ruleId: entry.ruleId || null,
      ruleTitle: entry.ruleTitle || null,
      coveredBy: covered ? { id: covered.id, title: covered.title } : null,
      suggestion: suggestRule(info),
    }
  }

  function recentEntries() {
    const items = liveEntries.concat(history.items)
    items.sort((left, right) => (right.time || 0) - (left.time || 0))
    const seen = new Set()
    const entries = []
    for (const entry of items) {
      if (seen.has(entry.key)) continue
      seen.add(entry.key)
      entries.push(entry)
      if (entries.length >= MAX_VIEW_RECENT) break
    }
    return entries
  }

  async function buildState(options = {}) {
    if (options.awaitHistory) {
      await ensureHistory(options.force === true)
    } else if (!history.loaded && !history.loading) {
      // Serve rules and live requests immediately; the next poll carries history.
      void ensureHistory(false)
    }
    const recent = recentEntries().map(publicRequest)
    return {
      enabled: library.enabled !== false,
      rules: library.rules.map(rule => ({
        id: rule.id,
        title: rule.title,
        tool: rule.tool,
        modes: Array.isArray(rule.modes) ? rule.modes : [],
        conditions: rule.conditions || {},
        enabled: rule.enabled !== false,
        hits: typeof rule.hits === 'number' ? rule.hits : 0,
        lastHitAt: rule.lastHitAt || null,
        createdAt: rule.createdAt || null,
        updatedAt: rule.updatedAt || null,
      })),
      recent,
      libraryPath: libraryFile,
      profile: process.env.DSH_PROFILE || null,
      history: {
        loadedAt: history.loadedAt || null,
        error: history.error,
        unavailable: history.unavailable === true,
        loading: Boolean(history.loading),
        scannedSessions: history.scannedSessions || 0,
        count: history.items.length,
        sessionLimit: HISTORY_SESSION_LIMIT,
        itemLimit: HISTORY_ITEM_LIMIT,
      },
      serverModes: SANDBOX_MODES.slice(),
      serverTime: Date.now(),
    }
  }

  function requireRule(id) {
    const rule = library.rules.find(candidate => candidate.id === id)
    if (!rule) throw failure('rule/not-found', '规则不存在或已被删除')
    return rule
  }

  function persistOrThrow() {
    try {
      persist()
    } catch (error) {
      throw failure('store/write-failed', '保存失败：' + errorMessage(error))
    }
  }

  function createStoredRule(rule, now, forcedEnabled) {
    return {
      id: randomUUID(),
      ...rule,
      enabled: forcedEnabled === undefined ? rule.enabled !== false : forcedEnabled === true,
      hits: 0,
      lastHitAt: null,
      createdAt: now,
      updatedAt: now,
    }
  }

  async function stateWithNotice(notice) {
    const view = await buildState({})
    if (notice) view.notice = notice
    return view
  }

  async function dispatch(body) {
    const request = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
    const op = typeof request.op === 'string' ? request.op : ''

    if (op === 'state') return buildState({})
    if (op === 'refreshHistory') return buildState({ awaitHistory: true, force: true })

    if (op === 'previewRule') {
      const normalized = sanitizeRuleInput(request.rule, { homeDir: homedir() })
      if (!normalized.ok) throw failure(normalized.error.code, normalized.error.message)
      await ensureHistory(false)
      const candidate = { ...normalized.rule, enabled: true }
      const entries = recentEntries()
      let count = 0
      for (const entry of entries) {
        if (matchRule(candidate, entry.info)) count += 1
      }
      return {
        total: entries.length,
        count,
        historyUnavailable: history.unavailable === true,
        historyError: history.error || null,
      }
    }

    if (op === 'setGlobalEnabled') {
      library.enabled = request.enabled === true
      library.updatedAt = Date.now()
      persistOrThrow()
      return buildState({})
    }

    if (op === 'addRule') {
      const normalized = sanitizeRuleInput(request.rule, { homeDir: homedir() })
      if (!normalized.ok) throw failure(normalized.error.code, normalized.error.message)
      const existing = library.rules.find(rule => rulesEquivalent(rule, normalized.rule))
      if (existing) {
        let notice = 'already-present'
        if (normalized.rule.enabled && existing.enabled === false) {
          existing.enabled = true
          existing.updatedAt = Date.now()
          library.updatedAt = existing.updatedAt
          persistOrThrow()
          notice = 're-enabled'
        }
        return stateWithNotice(notice)
      }
      const now = Date.now()
      library.rules.push(createStoredRule(normalized.rule, now))
      library.updatedAt = now
      persistOrThrow()
      return stateWithNotice('created')
    }

    if (op === 'importRules') {
      const incoming = Array.isArray(request.rules) ? request.rules : null
      if (incoming === null) throw failure('import/invalid', '导入内容格式不正确')
      if (incoming.length > 500) throw failure('import/too-many', '一次最多导入 500 条规则')
      const normalizedRules = []
      for (let index = 0; index < incoming.length; index += 1) {
        const indexLabel = index + 1
        const entry = incoming[index]
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则格式无效`, { index: indexLabel })
        }
        const unknownRuleFields = Object.keys(entry).filter(key => !IMPORT_RULE_FIELDS.has(key))
        if (unknownRuleFields.length > 0) {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则包含未知字段：${unknownRuleFields.join(', ')}`, { index: indexLabel })
        }
        if (entry.enabled !== undefined && typeof entry.enabled !== 'boolean') {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则的启用状态无效`, { index: indexLabel })
        }
        if (entry.title !== undefined && (typeof entry.title !== 'string' || entry.title.length > 200)) {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则的名称无效`, { index: indexLabel })
        }
        if (typeof entry.tool !== 'string') {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则缺少工具名`, { index: indexLabel })
        }
        if (entry.modes !== undefined && !Array.isArray(entry.modes)) {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则的审批级别格式无效`, { index: indexLabel })
        }
        if (entry.conditions !== undefined) {
          if (!entry.conditions || typeof entry.conditions !== 'object' || Array.isArray(entry.conditions)) {
            throw failure('import/invalid-rule', `第 ${indexLabel} 条规则的条件格式无效`, { index: indexLabel })
          }
          const unknownConditionFields = Object.keys(entry.conditions).filter(key => !IMPORT_CONDITION_FIELDS.has(key))
          if (unknownConditionFields.length > 0) {
            throw failure('import/invalid-rule', `第 ${indexLabel} 条规则包含未知条件：${unknownConditionFields.join(', ')}`, { index: indexLabel })
          }
          for (const [key, value] of Object.entries(entry.conditions)) {
            if (typeof value === 'string') continue
            if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
              throw failure('import/invalid-rule', `第 ${indexLabel} 条规则的条件 ${key} 格式无效`, { index: indexLabel })
            }
          }
        }
        const normalized = sanitizeRuleInput(entry, { homeDir: homedir() })
        if (!normalized.ok) {
          throw failure('import/invalid-rule', `第 ${indexLabel} 条规则无效：${normalized.error.message}`, {
            index: indexLabel,
            reasonCode: normalized.error.code,
          })
        }
        normalizedRules.push(normalized.rule)
      }
      const mode = request.mode === 'replace' ? 'replace' : 'merge'
      const now = Date.now()
      let importedCount = 0
      let skipped = 0
      if (mode === 'replace') {
        const accepted = []
        for (const rule of normalizedRules) {
          if (accepted.some(existing => rulesEquivalent(existing, rule))) {
            skipped += 1
            continue
          }
          accepted.push(rule)
        }
        library.rules = accepted.map(rule => createStoredRule(rule, now, false))
        importedCount = accepted.length
      } else {
        for (const rule of normalizedRules) {
          if (library.rules.some(existing => rulesEquivalent(existing, rule))) {
            skipped += 1
            continue
          }
          library.rules.push(createStoredRule(rule, now, false))
          importedCount += 1
        }
      }
      library.updatedAt = now
      persistOrThrow()
      const view = await buildState({})
      view.notice = {
        code: skipped > 0 ? 'importedWithSkipped' : 'imported',
        params: { n: importedCount, skipped },
      }
      return view
    }

    if (op === 'updateRule') {
      const rule = requireRule(typeof request.id === 'string' ? request.id : '')
      const normalized = sanitizeRuleInput(request.rule, { homeDir: homedir() })
      if (!normalized.ok) throw failure(normalized.error.code, normalized.error.message)
      const duplicate = library.rules.find(candidate => candidate.id !== rule.id && rulesEquivalent(candidate, normalized.rule))
      if (duplicate) throw failure('rule/duplicate', '已有一条相同的规则')
      const now = Date.now()
      rule.title = normalized.rule.title
      rule.tool = normalized.rule.tool
      rule.modes = normalized.rule.modes
      rule.conditions = normalized.rule.conditions
      rule.enabled = normalized.rule.enabled
      rule.updatedAt = now
      library.updatedAt = now
      persistOrThrow()
      return stateWithNotice('updated')
    }

    if (op === 'deleteRule') {
      const id = typeof request.id === 'string' ? request.id : ''
      const before = library.rules.length
      library.rules = library.rules.filter(rule => rule.id !== id)
      if (library.rules.length === before) throw failure('rule/not-found', '规则不存在或已被删除')
      library.updatedAt = Date.now()
      persistOrThrow()
      return stateWithNotice('deleted')
    }

    if (op === 'setRuleEnabled') {
      const rule = requireRule(typeof request.id === 'string' ? request.id : '')
      rule.enabled = request.enabled === true
      rule.updatedAt = Date.now()
      library.updatedAt = rule.updatedAt
      persistOrThrow()
      return buildState({})
    }

    throw failure('api/unknown-op', '未知操作')
  }

  async function handleRequest(connectionRequest) {
    let body
    try {
      body = await connectionRequest.json()
    } catch {
      return jsonResponse({ ok: false, error: { code: 'http/bad-json', message: '请求格式不正确' } })
    }
    try {
      return jsonResponse({ ok: true, value: await dispatch(body) })
    } catch (error) {
      log('warn', `request rejected: ${errorMessage(error)}`)
      return jsonResponse({
        ok: false,
        error: {
          code: error && typeof error.code === 'string' ? error.code : 'api/failed',
          message: errorMessage(error),
          ...(error && error.params ? { params: error.params } : {}),
        },
      })
    }
  }

  ctx.inject(['connection'], (scope) => {
    scope.effect(() => scope.connection.fetch.register({
      path: API_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: handleRequest,
    }), 'permission-whitelist: state API')
  })
}
