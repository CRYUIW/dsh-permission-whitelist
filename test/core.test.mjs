import assert from 'node:assert/strict'
import {
  describeApproval,
  escalationMode,
  findMatchingRule,
  matchGlob,
  matchRule,
  parseArgsFromReason,
  ruleKey,
  ruleSpecificity,
  rulesEquivalent,
  sanitizeRuleInput,
  suggestRule,
} from '../lib/core.js'

// escalation mode parsing, both asker formats
assert.equal(escalationMode('escalate sandbox to danger-full-access: do the thing'), 'danger-full-access')
assert.equal(escalationMode('escalate sandbox to workspace-write on host-a in /tmp: reason'), 'workspace-write')
assert.equal(escalationMode('user rejected tool "edit"'), undefined)
assert.equal(escalationMode(undefined), undefined)

// embedded plugin_manager args recovery
const reason = 'escalate sandbox to danger-full-access: plugin_manager {"action":"list_plugins","limit":100}. Profile changes persist across sessions; installed Host code runs outside the workspace sandbox.'
assert.deepEqual(parseArgsFromReason(reason, 'plugin_manager'), { action: 'list_plugins', limit: 100 })
assert.deepEqual(parseArgsFromReason('escalate sandbox to danger-full-access: just text', 'plugin_manager'), {})

// canonical fields from the real edit-tool argument shape
const editInfo = describeApproval({
  toolName: 'edit',
  reason: 'escalate sandbox to danger-full-access: 把 workbuddy/glm-5.4 加进授权表（profile 里）',
  args: {
    file_path: 'C:\\Users\\demo\\.dsh\\profiles\\desktop\\cordis.patch.yml',
    justification: '把 workbuddy/glm-5.4 加进授权表',
  },
})
assert.equal(editInfo.tool, 'edit')
assert.equal(editInfo.mode, 'danger-full-access')
assert.equal(editInfo.path, 'C:/Users/demo/.dsh/profiles/desktop/cordis.patch.yml')
assert.equal(editInfo.justification, '把 workbuddy/glm-5.4 加进授权表')

// bash/pwsh working directories are part of the path condition.
const bashInfo = describeApproval({
  toolName: 'bash',
  reason: 'escalate sandbox to danger-full-access: run build',
  args: { command: 'rm -rf build', workdir: 'C:/Users/demo/important' },
})
assert.equal(bashInfo.path, 'C:/Users/demo/important')
assert.equal(bashInfo.command, 'rm -rf build')
const cwdInfo = describeApproval({ toolName: 'pwsh', args: { command: 'dir', cwd: 'D:/work' } })
assert.equal(cwdInfo.path, 'D:/work')

// Without workdir/cwd, a shell tool uses the session cwd; relative workdirs resolve against it.
const bashNoWorkdir = describeApproval({
  toolName: 'bash',
  reason: 'escalate sandbox to danger-full-access: run build',
  args: { command: 'rm -rf build' },
  sessionCwd: 'C:/Users/demo/workspace',
})
assert.equal(bashNoWorkdir.path, 'C:/Users/demo/workspace')
const bashRelative = describeApproval({
  toolName: 'bash',
  reason: 'escalate sandbox to danger-full-access: run build',
  args: { command: 'rm -rf build', workdir: 'src/../build' },
  sessionCwd: 'C:/Users/demo/workspace',
})
assert.equal(bashRelative.path, 'C:/Users/demo/workspace/build')
const pwshRelative = describeApproval({
  toolName: 'pwsh',
  args: { command: 'dir', cwd: 'scripts' },
  sessionCwd: 'D:/work',
})
assert.equal(pwshRelative.path, 'D:/work/scripts')
const posixInfo = describeApproval({ toolName: 'bash', args: { command: 'ls' }, sessionCwd: '/home/demo/workspace' })
assert.equal(posixInfo.path, '/home/demo/workspace')
assert.equal(describeApproval({ toolName: 'bash', args: { command: 'ls' } }).path, undefined)

// Relative workdirs with no absolute session directory stay unresolved (no path condition).
const unresolvedWorkdir = describeApproval({ toolName: 'bash', args: { command: 'ls', workdir: 'src' } })
assert.equal(unresolvedWorkdir.path, undefined)
assert.deepEqual(suggestRule(unresolvedWorkdir).conditions, { command: ['ls'] })

// Request and rule paths normalize dot segments/trailing slashes and expand `~`.
const dirtyPathInfo = describeApproval({ toolName: 'edit', args: { file_path: 'C:/Users/you/x/../proj/' } })
assert.equal(dirtyPathInfo.path, 'C:/Users/you/proj')
for (const dirtyPath of ['C:/Users/you/proj/', 'C:/Users/you/./proj', 'C:/Users/you/x/../proj']) {
  assert.deepEqual(
    sanitizeRuleInput({ tool: 'edit', conditions: { path: [dirtyPath] } }).rule.conditions.path,
    ['C:/Users/you/proj'],
  )
}
const tildeRequest = describeApproval({
  toolName: 'edit',
  args: { file_path: '~/.ssh/config' },
  homeDir: 'C:/Users/you',
})
assert.equal(tildeRequest.path, 'C:/Users/you/.ssh/config')
const tildeRule = sanitizeRuleInput(
  { tool: 'edit', conditions: { path: ['~/.ssh/config'] } },
  { homeDir: 'C:/Users/you' },
)
assert.deepEqual(tildeRule.rule.conditions.path, ['C:/Users/you/.ssh/config'])
assert.equal(matchRule({ tool: 'edit', enabled: true, modes: [], conditions: tildeRule.rule.conditions }, tildeRequest), true)

// Prefixed shell tools such as ops_bash get their mode from args and resolve /d/... on Windows sessions.
const opsInfo = describeApproval({
  toolName: 'ops_bash',
  reason: 'just need a wider mode',
  args: {
    command: 'git status --short',
    workdir: '/d/repo/src',
    sandbox_permissions: 'danger-full-access',
    justification: 'just need a wider mode',
  },
  sessionCwd: 'D:/repo',
})
assert.equal(opsInfo.mode, 'danger-full-access')
assert.equal(opsInfo.path, 'D:/repo/src')
const opsSuggestion = suggestRule(opsInfo)
assert.deepEqual(opsSuggestion.modes, ['danger-full-access'])
assert.deepEqual(opsSuggestion.conditions, {
  path: ['D:/repo/src'],
  command: ['git status --short'],
})
const opsRelative = describeApproval({
  toolName: 'ops_bash',
  args: { command: 'git status --short', workdir: 'src' },
  sessionCwd: 'D:/repo',
})
assert.equal(opsRelative.path, 'D:/repo/src')
const customShell = describeApproval({
  toolName: 'custom_exec',
  args: { command: 'ls', workdir: 'sub' },
  sessionCwd: '/home/demo/repo',
})
assert.equal(customShell.path, '/home/demo/repo/sub')
const blankWorkdir = describeApproval({
  toolName: 'ops_bash',
  args: { command: 'ls', workdir: '   ' },
  sessionCwd: 'D:/repo',
})
assert.equal(blankWorkdir.path, 'D:/repo')
const argsModeInfo = describeApproval({
  toolName: 'bash',
  reason: 'escalate sandbox to workspace-write: hi',
  args: { command: 'ls', sandbox_permissions: 'danger-full-access' },
  sessionCwd: 'C:/work',
})
assert.equal(argsModeInfo.mode, 'danger-full-access')

// A selected remote execution host suppresses path conditions instead of recording the local cwd.
const remoteInfo = describeApproval({
  toolName: 'bash',
  args: { command: 'ls', workdir: 'C:/important' },
  sessionCwd: 'C:/local',
  remoteHost: true,
})
assert.equal(remoteInfo.path, undefined)
assert.equal(remoteInfo.remoteHost, true)
assert.deepEqual(suggestRule(remoteInfo).conditions, { command: ['ls'] })

// glob behavior
assert.equal(matchGlob('list_*', 'list_plugins'), true)
assert.equal(matchGlob('list_*', 'install_bundle'), false)
assert.equal(matchGlob('C:/Users/demo/.dsh/profiles/**', 'c:\\users\\demo\\.dsh\\profiles\\desktop\\cordis.patch.yml', true), true)
assert.equal(matchGlob('C:/Users/demo/.dsh/profiles/*', 'C:/Users/demo/.dsh/profiles/desktop/cordis.patch.yml', true), false)
assert.equal(matchGlob('git *', 'git status --short /tmp/file'), true)
// Pathological globs must not trigger catastrophic regex backtracking.
const messyGlobs = [
  ['a' + '**'.repeat(6) + 'b', 'a' + 'x'.repeat(58) + 'c'],
  ['a' + '*'.repeat(12) + 'b', 'a' + 'x'.repeat(58) + 'c'],
  ['*a'.repeat(8) + 'b', 'a'.repeat(40) + 'c'],
]
const globStarted = performance.now()
for (const [pattern, value] of messyGlobs) assert.equal(matchGlob(pattern, value, true), false)
assert.ok(performance.now() - globStarted < 250, 'glob matching must not backtrack catastrophically')

// sanitize
const sanitized = sanitizeRuleInput({
  title: ' 插件管理 · 查看列表 ',
  tool: ' plugin_manager ',
  modes: ['danger-full-access'],
  conditions: { action: ['list_plugins', 'list_bundles'], path: ' ~/.dsh/profiles/** ', bogus: ['ignored'] },
  enabled: true,
}, { homeDir: 'C:\\Users\\demo' })
assert.equal(sanitized.ok, true)
assert.equal(sanitized.rule.title, '插件管理 · 查看列表')
assert.deepEqual(sanitized.rule.modes, ['danger-full-access'])
assert.deepEqual(sanitized.rule.conditions, {
  action: ['list_plugins', 'list_bundles'],
  path: ['C:/Users/demo/.dsh/profiles/**'],
})
assert.equal(sanitizeRuleInput({ tool: '' }).ok, false)
assert.equal(sanitizeRuleInput({ tool: 'x', modes: ['danger-full-access', 'workspace-write'] }).ok, false)
assert.equal(sanitizeRuleInput({ tool: 'x', modes: ['nope'] }).ok, false)
// Newlines inside a command stay in one value; a comma inside a command or path stays literal.
assert.deepEqual(
  sanitizeRuleInput({ tool: 'x', conditions: { command: 'echo a, b\necho c' } }).rule.conditions,
  { command: ['echo a, b' + String.fromCharCode(10) + 'echo c'] },
)
assert.deepEqual(
  sanitizeRuleInput({ tool: 'x', conditions: { path: 'C:/a,b/c' } }).rule.conditions,
  { path: ['C:/a,b/c'] },
)

// matching
const rule = {
  id: 'r1', title: 'plugin manager reads', tool: 'plugin_manager', enabled: true,
  modes: ['danger-full-access'], conditions: { action: ['list_plugins', 'list_bundles'] },
}
const pmInfo = describeApproval({ toolName: 'plugin_manager', reason, args: parseArgsFromReason(reason, 'plugin_manager') })
assert.equal(findMatchingRule([rule], pmInfo)?.id, 'r1')
assert.equal(findMatchingRule([{ ...rule, enabled: false }], pmInfo), undefined)
assert.equal(findMatchingRule([{ ...rule, modes: ['workspace-write'] }], pmInfo), undefined)
assert.equal(findMatchingRule([{ ...rule, conditions: { action: ['install_bundle'] } }], pmInfo), undefined)
assert.equal(findMatchingRule([{ ...rule, conditions: {} }], pmInfo)?.id, 'r1')
// A narrow rule beats an earlier broad rule.
const broadRule = { id: 'broad', title: 'broad', tool: 'plugin_manager', enabled: true, modes: [], conditions: {} }
assert.equal(findMatchingRule([broadRule, rule], pmInfo)?.id, 'r1')
// Wildcard-filled conditions must not outrank literal conditions.
const fullInfo = {
  tool: 'edit', mode: 'danger-full-access', action: 'install_bundle',
  path: 'C:/Users/demo/.dsh/profiles/desktop/cordis.patch.yml', target: 'pkg', command: 'echo hi',
}
const wildcardRule = {
  id: 'wild', title: 'wild', tool: 'edit', enabled: true, modes: [],
  conditions: { action: ['*'], path: ['**'], target: ['*'] },
}
const preciseRule = {
  id: 'precise', title: 'precise', tool: 'edit', enabled: true, modes: ['danger-full-access'],
  conditions: { action: ['install_bundle'], path: ['C:/Users/demo/.dsh/profiles/**'] },
}
assert.equal(findMatchingRule([wildcardRule, preciseRule], fullInfo)?.id, 'precise')

// Command conditions are exact strings; wildcards are literal and shell syntax is not interpreted.
const commandRule = {
  id: 'cmd', title: 'git status', tool: 'bash', enabled: true, modes: [],
  conditions: { command: ['git status --short'] },
}
assert.equal(matchRule(commandRule, { tool: 'bash', command: 'git status --short' }), true)
assert.equal(matchRule(commandRule, { tool: 'bash', command: 'git status --short && echo pwned' }), false)
// Literal wildcard characters in commands are valid because commands are not globbed.
assert.equal(sanitizeRuleInput({ tool: 'bash', conditions: { command: 'git status*' } }).ok, true)
assert.equal(sanitizeRuleInput({ tool: 'bash', conditions: { command: 'find . -name "*.log"' } }).ok, true)

// Leading/trailing whitespace and trailing newlines are preserved and stay exact.
const trailingCommand = 'echo hi\n'
const trailingSanitized = sanitizeRuleInput({ tool: 'bash', conditions: { command: trailingCommand } })
assert.deepEqual(trailingSanitized.rule.conditions.command, [trailingCommand])
const trailingRule = {
  tool: 'bash', enabled: true, modes: [], conditions: trailingSanitized.rule.conditions,
}
assert.equal(matchRule(trailingRule, { tool: 'bash', command: trailingCommand }), true)
assert.equal(matchRule(trailingRule, { tool: 'bash', command: 'echo hi' }), false)
const spacedCommand = sanitizeRuleInput({ tool: 'bash', conditions: { command: '  echo hi  ' } })
assert.deepEqual(spacedCommand.rule.conditions.command, ['  echo hi  '])

// Commands allow up to 8000 characters; other condition values keep the 400-character limit.
assert.equal(sanitizeRuleInput({ tool: 'bash', conditions: { command: 'x'.repeat(8000) } }).ok, true)
assert.equal(
  sanitizeRuleInput({ tool: 'bash', conditions: { command: 'x'.repeat(8001) } }).error.code,
  'rule/condition-too-long',
)

// Command specificity is always literal, even when the command contains * or ?.
assert.equal(ruleSpecificity({ modes: [], conditions: { command: ['echo *.log'] } }), 20)
assert.equal(ruleSpecificity({ modes: [], conditions: { command: ['echo hi'] } }), 20)
const literalCommandRule = {
  id: 'literal-command', title: 'literal', tool: 'edit', enabled: true, modes: [],
  conditions: { command: ['echo *.log'] },
}
const widerRule = {
  id: 'wider', title: 'wider', tool: 'edit', enabled: true, modes: [],
  conditions: { action: ['list_*'], path: ['C:/**'] },
}
const starInfo = {
  tool: 'edit', mode: 'danger-full-access', action: 'list_plugins', path: 'C:/a', command: 'echo *.log',
}
assert.equal(findMatchingRule([widerRule, literalCommandRule], starInfo)?.id, 'literal-command')

// A multiline command is one value, never split into "or" alternatives.
const multilineCommand = 'git status --short\nrm -rf /tmp/x'
const multilineSanitized = sanitizeRuleInput({ tool: 'bash', conditions: { command: multilineCommand } })
assert.equal(multilineSanitized.ok, true)
assert.deepEqual(multilineSanitized.rule.conditions.command, [multilineCommand])
const multilineRule = {
  id: 'multi', title: 'multi', tool: 'bash', enabled: true, modes: [],
  conditions: { command: [multilineCommand] },
}
assert.equal(matchRule(multilineRule, { tool: 'bash', command: multilineCommand }), true)
assert.equal(matchRule(multilineRule, { tool: 'bash', command: 'git status --short' }), false)
assert.equal(
  sanitizeRuleInput({ tool: 'bash', conditions: { command: ['echo a', 'echo b'] } }).error.code,
  'rule/command-not-single',
)

// Suggestions include the working directory and the exact command; changing workdir stops matching.
const bashSuggestion = suggestRule(bashInfo)
assert.deepEqual(bashSuggestion.conditions, {
  path: ['C:/Users/demo/important'],
  command: ['rm -rf build'],
})
const bashRuleWithPath = {
  id: 'bash-rule', title: 'bash', tool: 'bash', enabled: true, modes: [],
  conditions: { path: ['C:/Users/demo/important'], command: ['rm -rf build'] },
}
assert.equal(matchRule(bashRuleWithPath, bashInfo), true)
assert.equal(matchRule(bashRuleWithPath, { ...bashInfo, path: 'C:/Users/other' }), false)
const noWorkdirSuggestion = suggestRule(bashNoWorkdir)
assert.deepEqual(noWorkdirSuggestion.conditions, {
  path: ['C:/Users/demo/workspace'],
  command: ['rm -rf build'],
})
const noWorkdirRule = {
  tool: 'bash', enabled: true, modes: [], conditions: noWorkdirSuggestion.conditions,
}
assert.equal(matchRule(noWorkdirRule, bashNoWorkdir), true)
assert.equal(matchRule(noWorkdirRule, { ...bashNoWorkdir, path: 'C:/Users/you/important' }), false)

// path matching on edit
const editRule = {
  id: 'r2', title: 'profile edits', tool: 'edit', enabled: true, modes: [],
  conditions: { path: ['C:/Users/demo/.dsh/profiles/**'] },
}
assert.equal(findMatchingRule([editRule], editInfo)?.id, 'r2')
assert.equal(findMatchingRule([{ ...editRule, conditions: { path: ['C:/Users/demo/.dsh/profiles/*'] } }], editInfo), undefined)

// suggestion shapes
const pmSuggestion = suggestRule(pmInfo)
assert.equal(pmSuggestion.tool, 'plugin_manager')
assert.deepEqual(pmSuggestion.modes, ['danger-full-access'])
assert.deepEqual(pmSuggestion.conditions, { action: ['list_plugins'] })
const installSuggestion = suggestRule(describeApproval({
  toolName: 'plugin_manager',
  reason: 'escalate sandbox to danger-full-access: plugin_manager {"action":"install_bundle"}',
  args: { action: 'install_bundle', target: 'dsh-workbuddy-bridge@0.6.0' },
}))
assert.deepEqual(installSuggestion.conditions, {
  action: ['install_bundle'],
  target: ['dsh-workbuddy-bridge@0.6.0'],
})
const editSuggestion = suggestRule(editInfo)
assert.deepEqual(editSuggestion.conditions, { path: ['C:/Users/demo/.dsh/profiles/desktop/cordis.patch.yml'] })
assert.deepEqual(editSuggestion.modes, ['danger-full-access'])

// equivalent rules
assert.equal(rulesEquivalent(rule, { ...rule, title: 'renamed', conditions: { action: ['list_bundles', 'list_plugins'] } }), true)
assert.equal(rulesEquivalent(rule, { ...rule, conditions: { action: ['list_plugins'] } }), false)
assert.equal(ruleKey(rule), ruleKey({ ...rule, conditions: { action: ['list_bundles', 'list_plugins'] } }))

console.log('permission-whitelist core tests passed')
