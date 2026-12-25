/**
 * Pure rule and matching helpers for the permission whitelist plugin.
 *
 * Kept free of Node/DOM APIs so the Host plugin and offline tests can import
 * the same behavior. A rule matches one approval request only when the tool,
 * the optional escalation level, and every conditioned argument agree.
 */

export const CONDITION_KEYS = ['action', 'path', 'target', 'command']
export const SANDBOX_MODES = ['workspace-write', 'danger-full-access']

/** Convert backslashes to slashes so Windows paths and rules compare evenly. */
export function normalizeSlashes(value) {
  return String(value).replace(/\\/g, '/')
}

/**
 * Compile a glob into tokens. Path patterns treat `*` as one path segment and
 * `**` as any depth (case-insensitive, as Windows paths are); other fields let
 * `*` span the whole value. Consecutive stars collapse, so `***` is `**`.
 */
function compileGlob(pattern, pathMode) {
  const source = pathMode ? normalizeSlashes(pattern) : String(pattern)
  const tokens = []
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === '*') {
      let count = 1
      while (source[i + 1] === '*') {
        count += 1
        i += 1
      }
      tokens.push({ type: 'star', crossesSlashes: !pathMode || count >= 2 })
    } else if (ch === '?') {
      tokens.push({ type: 'any' })
    } else {
      tokens.push({ type: 'char', value: pathMode ? ch.toLowerCase() : ch })
    }
  }
  return tokens
}

/**
 * Match one value against one glob pattern using a dynamic-programming pass:
 * no regex compilation and no backtracking, so many `*` tokens cannot stall
 * the Host approval listener.
 */
export function matchGlob(pattern, value, pathMode = false) {
  if (typeof pattern !== 'string' || typeof value !== 'string') return false
  const normalizedPattern = pathMode ? normalizeSlashes(pattern) : pattern
  const subject = pathMode ? normalizeSlashes(value) : value
  if (!normalizedPattern.includes('*') && !normalizedPattern.includes('?')) {
    return pathMode ? subject.toLowerCase() === normalizedPattern.toLowerCase() : subject === normalizedPattern
  }
  const comparable = pathMode ? subject.toLowerCase() : subject
  const tokens = compileGlob(normalizedPattern, pathMode)
  const length = subject.length
  let previous = new Uint8Array(length + 1)
  previous[0] = 1
  for (const token of tokens) {
    const next = new Uint8Array(length + 1)
    if (token.type === 'char') {
      for (let index = 0; index < length; index += 1) {
        if (previous[index] && comparable[index] === token.value) next[index + 1] = 1
      }
    } else if (token.type === 'any') {
      for (let index = 0; index < length; index += 1) {
        if (previous[index] && (!pathMode || subject[index] !== '/')) next[index + 1] = 1
      }
    } else {
      for (let index = 0; index <= length; index += 1) {
        let reachable = previous[index] ? 1 : 0
        if (!reachable && index > 0 && next[index - 1] && (token.crossesSlashes || subject[index - 1] !== '/')) {
          reachable = 1
        }
        next[index] = reachable
      }
    }
    previous = next
  }
  return previous[length] === 1
}

/**
 * The escalation target named in the approval reason, if the request is a
 * sandbox escalation. Other approval requests carry no level.
 */
export function escalationMode(reason) {
  if (typeof reason !== 'string') return undefined
  const match = /^escalate sandbox to ([a-z][a-z-]*)\b/.exec(reason.trim())
  return match ? match[1] : undefined
}

/**
 * Legacy display-only helper: some approval reasons embed a JSON object. Never
 * use its result for rule matching, suggestions, or prefill; the reason text
 * can be written by the model. Rule matching reads real tool-call arguments.
 */
export function parseArgsFromReason(reason, toolName) {
  if (typeof reason !== 'string' || typeof toolName !== 'string' || toolName.length === 0) return {}
  const marker = toolName + ' {'
  const at = reason.indexOf(marker)
  if (at < 0) return {}
  const start = at + toolName.length + 1
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < reason.length; i += 1) {
    const ch = reason[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      depth += 1
    } else if (ch === '}') {
      depth -= 1
      if (depth === 0) {
        try {
          const parsed = JSON.parse(reason.slice(start, i + 1))
          return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
        } catch {
          return {}
        }
      }
    }
  }
  return {}
}

function firstString(args, keys) {
  for (const key of keys) {
    const value = args[key]
    if (typeof value === 'string' && value.length > 0) return value
    if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  }
  return undefined
}

/** Whether a tool name denotes a shell-like tool (bash/pwsh or a prefixed variant such as ops_bash). */
export function isShellToolName(tool) {
  return typeof tool === 'string' && /(?:^|[_-])(?:bash|pwsh)$/i.test(tool)
}

/** A session workspace spelled like a Windows drive or UNC path. */
function isWindowsFlavouredPath(value) {
  if (typeof value !== 'string' || value.length === 0) return false
  return /^[A-Za-z]:[\\/]/.test(value) || value.startsWith('\\\\') || value.startsWith('//')
}

function isAbsoluteToolPath(value) {
  return value.startsWith('/') || /^[A-Za-z]:\//.test(value)
}

/** Collapse `.`/`..`/empty segments while preserving roots (POSIX, drive, UNC). */
function collapseToolPath(value) {
  let prefix = ''
  let rest = value
  const drive = /^([A-Za-z]:)\//.exec(value)
  if (drive) {
    prefix = drive[1] + '/'
    rest = value.slice(prefix.length)
  } else if (value.startsWith('//')) {
    prefix = '//'
    rest = value.slice(2)
  } else if (value.startsWith('/')) {
    prefix = '/'
    rest = value.slice(1)
  }
  const absolute = prefix.length > 0
  const parts = []
  for (const part of rest.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (parts.length > 0) parts.pop()
      else if (!absolute) parts.push('..')
      continue
    }
    parts.push(part)
  }
  if (prefix === '//') return '//' + parts.join('/')
  return prefix + parts.join('/')
}

/**
 * Make a shell tool's working directory absolute relative to the session cwd.
 * Returns undefined when a relative path has no absolute session directory.
 * On Windows-flavoured sessions, bash-style `/d/...` is mapped to `D:/...`.
 */
export function resolveToolPath(value, sessionCwd) {
  const normalized = normalizeSlashes(String(value))
  const rawBase = typeof sessionCwd === 'string' && sessionCwd.length > 0 ? sessionCwd : ''
  const base = rawBase ? normalizeSlashes(rawBase) : ''
  const windowsBase = rawBase.length > 0 && isWindowsFlavouredPath(rawBase)
  if (windowsBase && normalized.startsWith('/') && !normalized.startsWith('//')) {
    const drivePath = /^\/([A-Za-z])(?:\/(.*))?$/.exec(normalized)
    if (!drivePath) return undefined
    return collapseToolPath(`${drivePath[1].toUpperCase()}:/${drivePath[2] || ''}`)
  }
  if (isAbsoluteToolPath(normalized)) return collapseToolPath(normalized)
  if (/^[A-Za-z]:/.test(normalized)) {
    if (!windowsBase) return undefined
    const baseDrive = /^([A-Za-z]):/.exec(base)
    if (!baseDrive || baseDrive[1].toLowerCase() !== normalized[0].toLowerCase()) return undefined
    if (!isAbsoluteToolPath(base)) return undefined
    return collapseToolPath(base.replace(/\/+$/, '') + '/' + normalized.slice(2))
  }
  if (!base || !isAbsoluteToolPath(base)) return undefined
  return collapseToolPath(base.replace(/\/+$/, '') + '/' + normalized)
}

/** Normalize an actual request path: expand `~`, unify slashes, collapse dot segments. */
function normalizeActualPath(value, homeDir) {
  const expanded = typeof homeDir === 'string' && homeDir.length > 0
    ? expandHome(value, homeDir)
    : normalizeSlashes(value)
  const collapsed = collapseToolPath(expanded)
  return collapsed.length > 0 ? collapsed : expanded
}

/** Normalize a literal rule path; wildcard patterns keep their glob segments. */
function normalizeRulePath(value, homeDir) {
  const expanded = expandHome(value, homeDir)
  if (/[*?]/.test(expanded)) return expanded
  const collapsed = collapseToolPath(expanded)
  return collapsed.length > 0 ? collapsed : expanded
}

/**
 * Flatten one approval request into the fields rules match on. For shell-like
 * tools the path condition is the effective absolute working directory: an
 * explicit workdir/cwd resolved against the session cwd, or the session cwd
 * itself when no workdir/cwd argument was supplied. A selected remote host
 * suppresses the path condition instead of recording a misleading local path.
 */
export function describeApproval(input) {
  const source = input && typeof input === 'object' ? input : {}
  const args = source.args && typeof source.args === 'object' && !Array.isArray(source.args) ? source.args : {}
  const tool = typeof source.toolName === 'string' ? source.toolName : ''
  const sessionCwd = typeof source.sessionCwd === 'string' && source.sessionCwd.length > 0 ? source.sessionCwd : undefined
  const homeDir = typeof source.homeDir === 'string' && source.homeDir.length > 0 ? source.homeDir : undefined
  const remoteHost = source.remoteHost === true
  const rawWorkdir = firstString(args, ['workdir', 'cwd'])
  const workdirArg = typeof rawWorkdir === 'string' && rawWorkdir.trim().length > 0 ? rawWorkdir : undefined
  const fileArg = firstString(args, ['path', 'file_path', 'file', 'filePath'])
  const commandArg = firstString(args, ['command', 'cmd'])
  const shellLike = isShellToolName(tool) || (commandArg !== undefined && workdirArg !== undefined)
  const hasRealArgs = source.argsKnown !== false
  let pathValue
  if (!remoteHost && hasRealArgs) {
    if (shellLike) {
      const effective = workdirArg !== undefined ? workdirArg : sessionCwd
      if (effective !== undefined) pathValue = resolveToolPath(effective, sessionCwd)
    } else if (fileArg !== undefined) {
      pathValue = normalizeActualPath(fileArg, homeDir)
    } else if (workdirArg !== undefined) {
      pathValue = resolveToolPath(workdirArg, sessionCwd)
    }
  }
  const argsMode = typeof args.sandbox_permissions === 'string' && SANDBOX_MODES.includes(args.sandbox_permissions)
    ? args.sandbox_permissions
    : undefined
  const mode = argsMode !== undefined ? argsMode : escalationMode(source.reason)
  return {
    tool,
    mode,
    action: firstString(args, ['action']),
    path: pathValue,
    target: firstString(args, ['target']),
    command: commandArg,
    justification: firstString(args, ['justification']),
    reason: typeof source.reason === 'string' ? source.reason : undefined,
    remoteHost,
  }
}

function matchesCondition(patterns, value, pathMode) {
  if (!Array.isArray(patterns) || patterns.length === 0) return true
  const values = Array.isArray(value) ? value : [value]
  for (const candidate of values) {
    if (typeof candidate !== 'string' || candidate.length === 0) continue
    for (const pattern of patterns) {
      if (matchGlob(pattern, candidate, pathMode)) return true
    }
  }
  return false
}

/** Whether one rule matches the described request. Disabled rules never match. */
export function matchRule(rule, info) {
  if (!rule || rule.enabled === false || rule.enabled === undefined) return false
  if (!info || typeof info !== 'object') return false
  if (rule.tool !== info.tool) return false
  const modes = Array.isArray(rule.modes) ? rule.modes : []
  if (modes.length > 0 && (typeof info.mode !== 'string' || !modes.includes(info.mode))) return false
  const conditions = rule.conditions && typeof rule.conditions === 'object' ? rule.conditions : {}
  for (const key of CONDITION_KEYS) {
    if (key === 'command') {
      // Commands are matched as exact strings: shell syntax and globs are not interpreted.
      const commands = conditions[key]
      if (Array.isArray(commands) && commands.length > 0
        && (typeof info.command !== 'string' || !commands.includes(info.command))) return false
    } else if (!matchesCondition(conditions[key], info[key], key === 'path')) {
      return false
    }
  }
  return true
}

function conditionSpecificity(patterns, key) {
  // Command conditions are exact literals, even when the command contains * or ?.
  if (key === 'command') return 20
  const catchAll = patterns.some(pattern => typeof pattern === 'string' && (
    key === 'path' ? pattern === '**' : (pattern === '*' || pattern === '**')
  ))
  if (catchAll) return 1
  const hasWildcard = patterns.some(pattern => typeof pattern === 'string' && /[*?]/.test(pattern))
  return hasWildcard ? 5 : 20
}

/** Score a rule's narrowness; literal conditions outweigh wildcard ones. */
export function ruleSpecificity(rule) {
  if (!rule || typeof rule !== 'object') return -1
  let score = Array.isArray(rule.modes) && rule.modes.length > 0 ? 2 : 0
  const conditions = rule.conditions && typeof rule.conditions === 'object' ? rule.conditions : {}
  for (const key of CONDITION_KEYS) {
    const patterns = conditions[key]
    if (!Array.isArray(patterns) || patterns.length === 0) continue
    score += conditionSpecificity(patterns, key)
  }
  return score
}

/**
 * The most specific enabled rule matching the request. A narrow rule therefore
 * beats an earlier broad rule, regardless of stored order.
 */
export function findMatchingRule(rules, info) {
  if (!Array.isArray(rules)) return undefined
  let best
  let bestScore = -1
  for (const rule of rules) {
    if (!matchRule(rule, info)) continue
    const score = ruleSpecificity(rule)
    if (score > bestScore) {
      best = rule
      bestScore = score
    }
  }
  return best
}

function cleanList(value) {
  const list = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  const seen = new Set()
  const out = []
  for (const entry of list) {
    if (typeof entry !== 'string' && typeof entry !== 'number') continue
    const item = String(entry).trim()
    if (!item || seen.has(item)) continue
    seen.add(item)
    out.push(item)
  }
  return out
}

/** Like cleanList, but preserves the exact string (command whitespace and newlines are significant). */
function cleanExactList(value) {
  const list = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
  const seen = new Set()
  const out = []
  for (const entry of list) {
    if (typeof entry !== 'string' && typeof entry !== 'number') continue
    const item = typeof entry === 'string' ? entry : String(entry)
    if (item.trim().length === 0 || seen.has(item)) continue
    seen.add(item)
    out.push(item)
  }
  return out
}

/** Expand a leading `~` in a stored path pattern. */
export function expandHome(value, homeDir) {
  const normalized = normalizeSlashes(value)
  if (typeof homeDir !== 'string' || homeDir.length === 0) return normalized
  const home = normalizeSlashes(homeDir).replace(/\/+$/, '')
  if (normalized === '~') return home
  if (normalized.startsWith('~/')) return home + '/' + normalized.slice(2)
  return normalized
}

/**
 * Validate and normalize one user-authored rule. Only the shared condition
 * keys survive; unknown keys are ignored rather than stored.
 */
export function sanitizeRuleInput(input, options = {}) {
  const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const tool = typeof raw.tool === 'string' ? raw.tool.trim() : ''
  if (!tool) return { ok: false, error: { code: 'rule/tool-required', message: '工具名不能为空' } }
  if (tool.length > 160) return { ok: false, error: { code: 'rule/tool-too-long', message: '工具名过长' } }

  let title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title) title = tool
  if (title.length > 200) title = title.slice(0, 200)

  let modes = cleanList(raw.modes)
  modes = Array.from(new Set(modes)).sort()
  if (modes.length > 1) {
    return { ok: false, error: { code: 'rule/mode-invalid', message: '一条规则只能限定一个审批级别' } }
  }
  for (const mode of modes) {
    if (!SANDBOX_MODES.includes(mode)) {
      return { ok: false, error: { code: 'rule/mode-invalid', message: '未知的审批级别：' + mode } }
    }
  }

  const conditions = {}
  const sourceConditions = raw.conditions && typeof raw.conditions === 'object' && !Array.isArray(raw.conditions)
    ? raw.conditions
    : {}
  for (const key of CONDITION_KEYS) {
    let rawValues = sourceConditions[key]
    if (typeof rawValues === 'string') {
      // A string command may span multiple lines; keep the whole string as one value.
      rawValues = key === 'command' ? [rawValues] : rawValues.split(/\r?\n/)
    }
    let values = key === 'command' ? cleanExactList(rawValues) : cleanList(rawValues)
    if (key === 'path') {
      values = values.map(value => normalizeRulePath(value, options.homeDir))
    }
    if (key === 'command' && values.length > 1) {
      return {
        ok: false,
        error: {
          code: 'rule/command-not-single',
          message: '命令条件只能填写一条完整命令（可包含多行）',
        },
      }
    }
    if (values.length > 24) {
      return { ok: false, error: { code: 'rule/conditions-too-many', message: '条件过多（最多 24 个）' } }
    }
    const valueLimit = key === 'command' ? 8000 : 400
    if (values.some(value => value.length > valueLimit)) {
      return { ok: false, error: { code: 'rule/condition-too-long', message: '条件过长' } }
    }
    if (values.length > 0) conditions[key] = values
  }

  return {
    ok: true,
    rule: {
      title,
      tool,
      modes,
      conditions,
      enabled: raw.enabled !== false,
    },
  }
}

/** Stable identity used to avoid storing the same rule twice. */
export function ruleKey(rule) {
  const source = rule && typeof rule === 'object' ? rule : {}
  const modes = cleanList(source.modes).sort()
  const conditions = {}
  const sourceConditions = source.conditions && typeof source.conditions === 'object' ? source.conditions : {}
  for (const key of CONDITION_KEYS) {
    const values = (key === 'command' ? cleanExactList(sourceConditions[key]) : cleanList(sourceConditions[key])).slice().sort()
    if (values.length > 0) conditions[key] = values
  }
  return JSON.stringify({
    tool: typeof source.tool === 'string' ? source.tool : '',
    modes,
    conditions,
  })
}

export function rulesEquivalent(a, b) {
  return ruleKey(a) === ruleKey(b)
}

function basenameOf(value) {
  const normalized = normalizeSlashes(value).replace(/\/+$/, '')
  const at = normalized.lastIndexOf('/')
  return at >= 0 ? normalized.slice(at + 1) : normalized
}

/**
 * The narrowest useful new rule for one observed request: same tool and level,
 * plus every supported identifying argument the request carries (action,
 * path/workdir, target, command).
 */
export function suggestRule(info) {
  const source = info && typeof info === 'object' ? info : {}
  const tool = typeof source.tool === 'string' && source.tool.length > 0 ? source.tool : 'tool'
  const conditions = {}
  if (typeof source.action === 'string' && source.action.length > 0) conditions.action = [source.action]
  if (typeof source.path === 'string' && source.path.length > 0) conditions.path = [normalizeSlashes(source.path)]
  if (typeof source.target === 'string' && source.target.length > 0) conditions.target = [source.target]
  if (typeof source.command === 'string' && source.command.length > 0) conditions.command = [source.command]
  const modes = typeof source.mode === 'string' && SANDBOX_MODES.includes(source.mode) ? [source.mode] : []
  let subject = 'request'
  if (typeof source.action === 'string' && source.action.length > 0) {
    subject = source.action
    if (typeof source.target === 'string' && source.target.length > 0) subject += ' · ' + source.target
  }
  else if (typeof source.command === 'string' && source.command.length > 0) subject = source.command.replace(/\s+/g, ' ').trim()
  else if (typeof source.path === 'string' && source.path.length > 0) subject = basenameOf(source.path)
  else if (typeof source.target === 'string' && source.target.length > 0) subject = source.target
  else if (typeof source.mode === 'string' && source.mode.length > 0) subject = source.mode
  let title = tool + ' · ' + subject
  if (title.length > 120) title = title.slice(0, 117) + '...'
  return { title, tool, modes, conditions, enabled: true }
}
