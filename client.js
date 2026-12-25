/* Permission whitelist — browser half. Plain script for the DSH Web module loader. */
(function () {
  'use strict';

  var React = null;
  var h = null;
  var PACKAGE_ID = '@local/dsh-permission-whitelist';
  var PANEL_ID = 'permission-whitelist';
  var API_PATH = '/api/permission-whitelist';
  var NS = 'permissionWhitelist';

  var zh = {
    nav: '权限白名单',
    docTitle: '权限白名单',
    subtitle: '提前审核可自动通过的审批：命中已启用规则时直接放行并保留审计记录，其余请求照常询问你。',
    master: '启用自动放行',
    masterOn: '命中已启用规则的审批会自动通过。',
    masterOff: '当前关闭：所有审批仍然询问你。',
    scope: '生效范围：本机当前 DSH 配置下的所有会话。',
    rulesTitle: '白名单规则',
    rulesHint: '规则需要同时匹配工具、审批级别（如有限制）和全部填写条件；命中时更具体的规则优先。',
    rulesEmpty: '还没有规则。可以从下面的最近请求里挑一条加入白名单。',
    addRule: '新建规则',
    edit: '编辑',
    remove: '删除',
    confirmRemove: '确认删除',
    cancel: '取消',
    save: '保存',
    saving: '保存中…',
    ruleTitle: '名称',
    ruleTitlePlaceholder: '例如：插件管理 · 查看列表',
    ruleTool: '工具',
    ruleToolPlaceholder: '例如：plugin_manager',
    ruleMode: '审批级别',
    ruleModeAny: '任意级别',
    ruleAction: '动作（可选）',
    ruleActionPlaceholder: '例如：list_plugins 或 list_*',
    rulePath: '路径 / 工作目录（可选）',
    rulePathPlaceholder: '例如：C:/Users/you/project 或 C:/Users/you/.dsh/profiles/**',
    ruleTarget: '目标（可选）',
    ruleTargetPlaceholder: '例如：dsh-*',
    ruleCommand: '命令（可选，精确匹配）',
    ruleCommandPlaceholder: '例如：git status --short',
    ruleConditionHint: '条件留空表示只按工具和级别匹配。动作、路径、目标每行一个值，支持 * 和 **；路径同时涵盖文件路径与 bash/pwsh 的有效工作目录。命令只做整条字符串的精确匹配，* 和 ? 按字面字符处理，首尾空白和换行也会保留，可包含多行（最多 8000 个字符）。',
    ruleEnabled: '保存后启用',
    ruleHits: '已放行 {n} 次',
    ruleNoConditions: '无附加条件',
    ruleBroadWarning: '这条规则没有附加条件：会匹配该工具在这个级别下的所有审批请求。',
    ruleWildcardWarning: '条件里含通配符，匹配范围会更宽，请确认。',
    ruleWorkdirWarning: '这是 shell 类规则（bash/pwsh，或 ops_bash 等变体），但没有填写路径/工作目录条件：同一条命令在其他工作目录也可能命中。建议填写工作目录。',
    broadBadge: '宽范围',
    inWhitelistPaused: '规则已覆盖（总开关关闭）',
    pausedHint: '自动放行总开关已关闭，以下规则暂时都不会生效。',
    ruleToolLabel: '工具',
    ruleModeLabel: '级别',
    ruleActionLabel: '动作',
    rulePathLabel: '路径/工作目录',
    ruleTargetLabel: '目标',
    ruleCommandLabel: '命令',
    formNew: '新建规则',
    formEdit: '编辑规则',
    validationTitle: '请填写名称',
    validationTool: '请填写工具名',
    recentTitle: '最近审批请求',
    recentHint: '翻看最近 12 个非子智能体会话里的审批请求；点“加入白名单”会按这条请求预填规则，由你确认后保存。',
    recentEmpty: '最近没有找到审批请求。',
    recentLoading: '正在读取最近记录…',
    refresh: '刷新',
    historyLoading: '刷新中…',
    addToWhitelist: '加入白名单',
    inWhitelist: '已在白名单',
    outcomeAuto: '白名单放行',
    outcomeAllowed: '已批准',
    outcomeRejected: '已拒绝',
    outcomeCancelled: '已取消',
    outcomeUnavailable: '无审批通道',
    outcomePending: '待处理',
    outcomeUnknown: '未知',
    sourceHistory: '历史',
    historyUnavailable: '当前配置没有会话查询服务，暂不能读取历史请求；本次运行中的请求仍会显示。',
    historyError: '历史请求读取失败：{msg}',
    requestJustification: '理由',
    details: '查看完整理由',
    libraryPath: '数据文件',
    profile: '配置',
    footerNote: '白名单保存在本机，不会发送到网络。停用本插件后不再自动放行任何审批。',
    loading: '加载中…',
    errorPrefix: '操作失败：',
    errorUnknown: '未知错误',
    noticeCreated: '规则已保存。',
    noticeAlreadyPresent: '已有相同的规则，未重复添加。',
    noticeReEnabled: '已重新启用相同的规则。',
    noticeUpdated: '规则已更新。',
    noticeDeleted: '规则已删除。',
    exportRules: '导出规则',
    importRules: '导入规则',
    searchRulesPlaceholder: '搜索规则（名称、工具、条件）',
    searchRequestsPlaceholder: '搜索请求（工具、动作、路径、理由）',
    noMatchingRules: '没有匹配的规则。',
    noMatchingRequests: '没有匹配的请求。',
    groupSimilar: '合并相似请求',
    groupSimilarHint: '按预填规则的形状合并；参数细节不同的请求也可能被合并，取消勾选可查看每一条。',
    requestRepeat: '相似请求 {n} 次',
    groupOutcomeSummary: '组内结果：{summary}',
    previewHint: '填写工具后可预览规则会匹配多少条最近请求。',
    previewLoading: '正在检查匹配范围…',
    previewMatch: '最近 {total} 条审批请求中，有 {n} 条匹配当前条件。',
    previewEmpty: '还没有可预览的审批请求。',
    previewNoMatch: '当前条件匹配不到最近请求；规则仍会对之后的新请求生效。',
    previewHistoryLimited: '历史记录当前不可用或读取失败，预览只包含本次运行中的请求。',
    previewError: '匹配预览失败：{msg}',
    importTitle: '导入规则',
    importSummary: '文件“{file}”里有 {n} 条规则。',
    importMerge: '合并到现有规则',
    importReplace: '替换现有规则',
    importReplaceWarning: '替换会删除现有的 {n} 条规则。',
    importSafeNote: '导入的规则会先设为停用，需要你审核后再启用；不会导入审批记录、会话日志或命中计数。',
    importConfirm: '确认导入',
    importing: '导入中…',
    importInvalidFile: '导入文件格式不正确，应为包含 rules 数组的 JSON。',
    importFileTooLarge: '导入文件过大。',
    noticeImported: '已导入 {n} 条规则，全部设为停用，请审核后启用。',
    noticeImportedSkipped: '已导入 {n} 条规则，跳过 {skipped} 条重复规则；全部设为停用，请审核后启用。',
    noticeExported: '已导出 {n} 条规则。',
    legalHint: '使用前请阅读插件包中的 LEGAL.md（风险与法律声明）；下载、安装、启用或使用本插件即表示你已阅读并同意该声明。',
    errorToolRequired: '请填写工具名',
    errorToolTooLong: '工具名过长',
    errorModeInvalid: '审批级别无效',
    errorConditionsTooMany: '条件过多（每条规则最多 24 个值）',
    errorConditionTooLong: '条件过长（命令最多 8000 个字符，其他条件每个值最多 400 个字符）',
    errorRuleNotFound: '规则不存在或已被删除',
    errorRuleDuplicate: '已有一条相同的规则',
    errorCommandNotSingle: '命令条件只能填写一条完整命令（可包含多行）',
    errorStoreFailed: '保存白名单失败',
    errorBadRequest: '请求格式不正确',
    errorUnknownOp: '未知操作',
    errorImportInvalid: '导入内容格式不正确',
    errorImportTooMany: '一次最多导入 500 条规则',
    errorImportInvalidRule: '导入文件里有无效的规则（第 {index} 条），请检查字段格式',
    errorImportInvalidRuleReason: '导入文件里有无效的规则（第 {index} 条）：{reason}'
  };

  var en = {
    nav: 'Permission whitelist',
    docTitle: 'Permission whitelist',
    subtitle: 'Pre-approve approvals that may pass automatically. Matching requests are granted with the normal audit records; everything else still asks you.',
    master: 'Auto-approve enabled',
    masterOn: 'Matching requests covered by an enabled rule are granted automatically.',
    masterOff: 'Currently off: every request still asks you.',
    scope: 'Applies to every conversation in this local DSH configuration.',
    rulesTitle: 'Whitelist rules',
    rulesHint: 'A rule must match the tool, the approval level (when set), and every condition you fill in. More specific matching rules win.',
    rulesEmpty: 'No rules yet. Add one from a recent request below.',
    addRule: 'New rule',
    edit: 'Edit',
    remove: 'Delete',
    confirmRemove: 'Confirm delete',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving…',
    ruleTitle: 'Name',
    ruleTitlePlaceholder: 'Example: Plugin manager · List plugins',
    ruleTool: 'Tool',
    ruleToolPlaceholder: 'Example: plugin_manager',
    ruleMode: 'Approval level',
    ruleModeAny: 'Any level',
    ruleAction: 'Action (optional)',
    ruleActionPlaceholder: 'Example: list_plugins or list_*',
    rulePath: 'Path / working directory (optional)',
    rulePathPlaceholder: 'Example: C:/Users/you/project or C:/Users/you/.dsh/profiles/**',
    ruleTarget: 'Target (optional)',
    ruleTargetPlaceholder: 'Example: dsh-*',
    ruleCommand: 'Command (optional, exact match)',
    ruleCommandPlaceholder: 'Example: git status --short',
    ruleConditionHint: 'Leave conditions empty to match only by tool and level. Put one value per line for action, path, and target; they support * and **; path also covers file paths and the effective bash/pwsh working directory. Commands are matched as one exact full string (leading/trailing whitespace and newlines are preserved; up to 8000 characters); * and ? are literal.',
    ruleEnabled: 'Enable after save',
    ruleHits: 'Approved {n} times',
    ruleNoConditions: 'No extra conditions',
    ruleBroadWarning: 'This rule has no extra conditions: it matches every approval for this tool at this level.',
    ruleWildcardWarning: 'A condition contains a wildcard, which widens the match. Please confirm.',
    ruleWorkdirWarning: 'This shell-like rule (bash/pwsh, or a variant such as ops_bash) has no path/working-directory condition: the same command can match in other working directories. Add a working directory.',
    broadBadge: 'Broad',
    inWhitelistPaused: 'Covered (master off)',
    pausedHint: 'Auto-approve is switched off; none of the rules below take effect right now.',
    ruleToolLabel: 'Tool',
    ruleModeLabel: 'Level',
    ruleActionLabel: 'Action',
    rulePathLabel: 'Path / workdir',
    ruleTargetLabel: 'Target',
    ruleCommandLabel: 'Command',
    formNew: 'New rule',
    formEdit: 'Edit rule',
    validationTitle: 'Enter a name',
    validationTool: 'Enter a tool name',
    recentTitle: 'Recent approval requests',
    recentHint: 'Review approval requests from the 12 most recent non-subagent conversations. “Add to whitelist” pre-fills a rule from that request for you to confirm.',
    recentEmpty: 'No recent approval requests found.',
    recentLoading: 'Loading recent requests…',
    refresh: 'Refresh',
    historyLoading: 'Refreshing…',
    addToWhitelist: 'Add to whitelist',
    inWhitelist: 'In whitelist',
    outcomeAuto: 'Whitelisted',
    outcomeAllowed: 'Approved',
    outcomeRejected: 'Rejected',
    outcomeCancelled: 'Cancelled',
    outcomeUnavailable: 'No approval channel',
    outcomePending: 'Pending',
    outcomeUnknown: 'Unknown',
    sourceHistory: 'History',
    historyUnavailable: 'This configuration has no session query service, so history is unavailable; requests from this run still appear.',
    historyError: 'Could not read history: {msg}',
    requestJustification: 'Reason',
    details: 'Show full reason',
    libraryPath: 'Data file',
    profile: 'Profile',
    footerNote: 'The whitelist is stored locally and never sent over the network. Disabling this plugin stops all automatic grants.',
    loading: 'Loading…',
    errorPrefix: 'Operation failed: ',
    errorUnknown: 'Unknown error',
    noticeCreated: 'Rule saved.',
    noticeAlreadyPresent: 'An identical rule already exists; nothing was added.',
    noticeReEnabled: 'The existing identical rule was enabled again.',
    noticeUpdated: 'Rule updated.',
    noticeDeleted: 'Rule deleted.',
    exportRules: 'Export rules',
    importRules: 'Import rules',
    searchRulesPlaceholder: 'Search rules (name, tool, conditions)',
    searchRequestsPlaceholder: 'Search requests (tool, action, path, reason)',
    noMatchingRules: 'No matching rules.',
    noMatchingRequests: 'No matching requests.',
    groupSimilar: 'Group similar requests',
    groupSimilarHint: 'Groups requests that suggest the same rule shape; requests with different hidden arguments may be merged too—uncheck to see every request.',
    requestRepeat: '{n} similar requests',
    groupOutcomeSummary: 'Group outcomes: {summary}',
    previewHint: 'Enter a tool to preview how many recent requests this rule would match.',
    previewLoading: 'Checking the match range…',
    previewMatch: '{n} of the {total} recent approval requests match the current conditions.',
    previewEmpty: 'There are no recent approval requests to preview yet.',
    previewNoMatch: 'No recent request matches the current conditions; the rule will still apply to future requests.',
    previewHistoryLimited: 'History is unavailable or the history scan failed; the preview only includes requests from this run.',
    previewError: 'Match preview failed: {msg}',
    importTitle: 'Import rules',
    importSummary: 'The file “{file}” contains {n} rules.',
    importMerge: 'Merge with existing rules',
    importReplace: 'Replace existing rules',
    importReplaceWarning: 'Replacing will delete the existing {n} rules.',
    importSafeNote: 'Imported rules are disabled until you review and enable them; approval records, session logs, and hit counts are not imported.',
    importConfirm: 'Import',
    importing: 'Importing…',
    importInvalidFile: 'Invalid import file; expected JSON with a rules array.',
    importFileTooLarge: 'The import file is too large.',
    noticeImported: 'Imported {n} rules; all are disabled, so review and enable them first.',
    noticeImportedSkipped: 'Imported {n} rules and skipped {skipped} duplicates; all imported rules are disabled, so review and enable them first.',
    noticeExported: 'Exported {n} rules.',
    legalHint: 'Read LEGAL.md (Risk & Legal Notice) in the plugin package before use; downloading, installing, enabling, or using the plugin means you accept it.',
    errorToolRequired: 'Enter a tool name',
    errorToolTooLong: 'Tool name is too long',
    errorModeInvalid: 'Invalid approval level',
    errorConditionsTooMany: 'Too many condition values (at most 24 per rule)',
    errorConditionTooLong: 'Condition value is too long (up to 8000 characters for a command, 400 for other values)',
    errorRuleNotFound: 'Rule not found or already deleted',
    errorRuleDuplicate: 'An identical rule already exists',
    errorCommandNotSingle: 'A command condition must be one full command (it may contain multiple lines)',
    errorStoreFailed: 'Could not save the whitelist',
    errorBadRequest: 'The request was not valid JSON',
    errorUnknownOp: 'Unknown operation',
    errorImportInvalid: 'The import content is not valid',
    errorImportTooMany: 'At most 500 rules can be imported at once',
    errorImportInvalidRule: 'The import file contains an invalid rule (rule #{index}); check its fields',
    errorImportInvalidRuleReason: 'The import file contains an invalid rule (rule #{index}): {reason}'
  };

  var CSS = [
    '.pw-root{min-height:100%;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);',
    'padding:24px;padding-top:calc(24px + var(--dsh-frame-top-clearance,0px));}',
    '.pw-root *{box-sizing:border-box;min-width:0;}',
    '.pw-page{max-width:980px;margin:0 auto;display:flex;flex-direction:column;gap:16px;}',
    '.pw-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;}',
    '.pw-head-text{flex:1 1 420px;min-width:0;}',
    '.pw-h1{margin:0;font-size:22px;line-height:1.3;font-weight:600;letter-spacing:-0.01em;}',
    '.pw-sub{margin:6px 0 0;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary);}',
    '.pw-muted{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);}',
    '.pw-scope{margin:6px 0 0;}',
    '.pw-master-card{flex:0 1 360px;display:flex;align-items:center;justify-content:space-between;gap:14px;',
    'padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}',
    '.pw-master-text{min-width:0;}',
    '.pw-master-title{font-size:13px;font-weight:600;margin:0 0 2px;}',
    '.pw-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:16px 18px;}',
    '.pw-section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px;}',
    '.pw-section-head .pw-btn{flex:none;}',
    '.pw-head-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;}',
    '.pw-section-title{margin:0 0 4px;font-size:14px;line-height:1.4;font-weight:600;}',
    '.pw-section-hint{margin:0;}',
    '.pw-btn{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;',
    'min-height:30px;padding:4px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;',
    'background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;',
    'cursor:pointer;white-space:nowrap;}',
    '.pw-btn:hover{border-color:var(--dsw-alias-brand-primary);}',
    '.pw-btn:disabled{opacity:0.5;cursor:default;}',
    '.pw-btn-small{min-height:24px;padding:2px 9px;font-size:12px;line-height:18px;}',
    '.pw-btn-primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);}',
    '.pw-btn-danger{color:var(--dsw-alias-state-error-primary);}',
    '.pw-switch{position:relative;flex:none;width:38px;height:22px;padding:0;border:1px solid var(--dsw-alias-border-l2);',
    'border-radius:999px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;transition:background 140ms ease,border-color 140ms ease;}',
    '.pw-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);}',
    '.pw-switch:disabled{opacity:0.5;cursor:default;}',
    '.pw-switch-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;',
    'background:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);',
    'transition:transform 140ms ease;}',
    '.pw-switch[aria-checked="true"] .pw-switch-knob{transform:translateX(16px);}',
    '.pw-error{padding:10px 12px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:10px;',
    'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);font-size:13px;line-height:1.5;word-break:break-word;}',
    '.pw-error-inline{margin:0 0 10px;}',
    '.pw-notice{padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;',
    'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-success-primary);font-size:13px;line-height:1.5;}',
    '.pw-note{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);margin:0 0 8px;}',
    '.pw-note-warn{color:var(--dsw-alias-state-warn-primary);}',
    '.pw-empty{font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary);padding:4px 0 2px;}',
    '.pw-rule-list,.pw-req-list{display:flex;flex-direction:column;}',
    '.pw-rule{display:flex;align-items:flex-start;gap:12px;padding:12px 0;}',
    '.pw-rule:first-child{padding-top:2px;}',
    '.pw-rule:last-child{padding-bottom:0;}',
    '.pw-rule + .pw-rule{border-top:1px solid var(--dsw-alias-border-l1);}',
    '.pw-rule-main{flex:1 1 auto;min-width:0;}',
    '.pw-rule-title{font-size:13px;font-weight:600;line-height:1.45;margin:1px 0 5px;word-break:break-word;}',
    '.pw-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
    '.pw-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:1px 8px;border-radius:999px;',
    'border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);',
    'font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}',
    '.pw-chip-label{flex:none;}',
    '.pw-chip-value{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;',
    'color:var(--dsw-alias-label-primary);max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.pw-chip-muted{background:transparent;}',
    '.pw-rule-side{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;flex:0 1 auto;}',
    '.pw-hits{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;margin-right:2px;}',
    '.pw-form{background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;',
    'padding:14px 14px 12px;margin:0 0 14px;}',
    '.pw-form-title{margin:0 0 10px;font-size:13px;line-height:1.4;font-weight:600;}',
    '.pw-form-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px 12px;}',
    '.pw-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--dsw-alias-label-secondary);}',
    '.pw-field-full{grid-column:1 / -1;}',
    '.pw-input,.pw-select{width:100%;min-height:30px;padding:5px 8px;border:1px solid var(--dsw-alias-border-l2);',
    'border-radius:7px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;}',
    '.pw-textarea{min-height:54px;line-height:1.5;resize:vertical;',
    'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;}',
    '.pw-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:0.65;}',
    '.pw-form-hint{grid-column:1 / -1;margin:0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);}',
    '.pw-form-warning{margin:10px 0 0;font-size:12px;line-height:1.5;color:var(--dsw-alias-state-warn-primary);}',
    '.pw-preview{margin:8px 0 0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}',
    '.pw-form-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px;}',
    '.pw-form-buttons{display:flex;align-items:center;gap:8px;}',
    '.pw-import-options{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:10px 0 6px;}',
    '.pw-import-note{margin:6px 0 0;}',
    '.pw-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px;}',
    '.pw-search{flex:1 1 260px;min-width:0;}',
    '.pw-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;}',
    '.pw-check input{accent-color:var(--dsw-alias-brand-primary);}',
    '.pw-validation{margin:8px 0 0;font-size:12px;line-height:1.4;color:var(--dsw-alias-state-error-primary);}',
    '.pw-req{display:flex;align-items:flex-start;gap:12px;padding:12px 0;}',
    '.pw-req:first-child{padding-top:2px;}',
    '.pw-req:last-child{padding-bottom:0;}',
    '.pw-req + .pw-req{border-top:1px solid var(--dsw-alias-border-l1);}',
    '.pw-req-main{flex:1 1 auto;min-width:0;}',
    '.pw-req-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
    '.pw-tool{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;font-weight:600;',
    'color:var(--dsw-alias-label-primary);}',
    '.pw-req-time{margin-left:auto;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);white-space:nowrap;}',
    '.pw-req-reason{margin-top:6px;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);',
    'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;}',
    '.pw-req-reason-label{opacity:0.85;}',
    '.pw-req-outcomes{margin-top:4px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}',
    '.pw-details{margin-top:4px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}',
    '.pw-details summary{cursor:pointer;user-select:none;}',
    '.pw-details-text{margin:6px 0 0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;',
    'background:var(--dsw-alias-bg-base);white-space:pre-wrap;word-break:break-word;',
    'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.5;',
    'color:var(--dsw-alias-label-primary);max-height:200px;overflow:auto;}',
    '.pw-req-side{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:none;}',
    '.pw-badge{display:inline-flex;align-items:center;padding:1px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);',
    'background:var(--dsw-alias-bg-layer-2);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;}',
    '.pw-badge-ok{color:var(--dsw-alias-state-success-primary);}',
    '.pw-badge-error{color:var(--dsw-alias-state-error-primary);}',
    '.pw-badge-warn{color:var(--dsw-alias-state-warn-primary);}',
    '.pw-badge-idle{color:var(--dsw-alias-state-idle-primary);}',
    '.pw-badge-inline{margin-left:6px;vertical-align:middle;}',
    '.pw-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;',
    'clip:rect(0,0,0,0);white-space:nowrap;border:0;}',
    '.pw-footer{display:flex;flex-direction:column;gap:4px;padding:2px 2px 10px;}',
    '.pw-path{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);word-break:break-all;}',
    '.pw-path code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-primary);}',
    '.pw-loading{padding:18px;}',
    '.pw-root .pw-btn:focus-visible,.pw-root .pw-switch:focus-visible,.pw-root .pw-input:focus-visible,.pw-root .pw-select:focus-visible{',
    'outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}',
    '.pw-root .pw-input:focus,.pw-root .pw-select:focus{border-color:var(--dsw-alias-brand-primary);}',
    '@media (prefers-reduced-motion:reduce){.pw-switch,.pw-switch-knob{transition:none;}}',
    '@media (max-width:720px){.pw-root{padding:16px;padding-top:calc(16px + var(--dsh-frame-top-clearance,0px));}',
    '.pw-master-card{flex:1 1 100%;}.pw-form-grid{grid-template-columns:minmax(0,1fr);}',
    '.pw-head-actions{width:100%;justify-content:flex-start;}',
    '.pw-rule{flex-wrap:wrap;}.pw-rule-side{width:100%;justify-content:flex-start;}',
    '.pw-req{flex-direction:column;}.pw-req-side{flex-direction:row;align-items:center;width:100%;justify-content:space-between;}',
    '.pw-req-time{margin-left:0;}.pw-chip-value{max-width:220px;}}'
  ].join('');

  function splitList(value) {
    if (value === undefined || value === null) return [];
    return String(value).split(/\r?\n/).map(function (entry) { return entry.trim(); }).filter(function (entry) { return entry.length > 0; });
  }

  function splitCommand(value) {
    if (value === undefined || value === null) return [];
    var command = String(value);
    return command.trim().length > 0 ? [command] : [];
  }

  function isShellTool(tool) {
    var name = String(tool === undefined || tool === null ? '' : tool).trim();
    return /(?:^|[_-])(?:bash|pwsh)$/i.test(name);
  }

  function formatTime(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '';
    try { return new Date(value).toLocaleString(); } catch (error) { return ''; }
  }

  function strippedReason(reason) {
    if (typeof reason !== 'string') return '';
    var stripped = reason.replace(/^escalate sandbox to [a-z][a-z-]*:\s*/, '');
    if (stripped === reason) {
      stripped = reason.replace(/^escalate sandbox to [a-z][a-z-]* on .*? in .*?: /, '');
    }
    return stripped.trim();
  }

  var ERROR_KEYS = {
    'rule/tool-required': 'errorToolRequired',
    'rule/tool-too-long': 'errorToolTooLong',
    'rule/mode-invalid': 'errorModeInvalid',
    'rule/conditions-too-many': 'errorConditionsTooMany',
    'rule/condition-too-long': 'errorConditionTooLong',
    'rule/not-found': 'errorRuleNotFound',
    'rule/duplicate': 'errorRuleDuplicate',
    'rule/command-not-single': 'errorCommandNotSingle',
    'store/write-failed': 'errorStoreFailed',
    'http/bad-json': 'errorBadRequest',
    'api/unknown-op': 'errorUnknownOp',
    'import/invalid': 'errorImportInvalid',
    'import/too-many': 'errorImportTooMany',
    'import/invalid-rule': 'errorImportInvalidRule'
  };

  function errorMessageOf(response, t) {
    var error = response && response.error ? response.error : null;
    var key = error && error.code ? ERROR_KEYS[error.code] : null;
    if (key === 'errorImportInvalidRule') {
      var params = error.params ? Object.assign({}, error.params) : {};
      var reasonKey = params.reasonCode && ERROR_KEYS[params.reasonCode] ? ERROR_KEYS[params.reasonCode] : null;
      if (reasonKey) {
        params.reason = t(reasonKey);
        return t('errorImportInvalidRuleReason', params);
      }
      return t(key, params);
    }
    if (key) return t(key, error && error.params ? error.params : undefined);
    if (error && error.message) return error.message;
    return t('errorUnknown');
  }

  var NOTICE_KEYS = {
    created: 'noticeCreated',
    'already-present': 'noticeAlreadyPresent',
    're-enabled': 'noticeReEnabled',
    updated: 'noticeUpdated',
    deleted: 'noticeDeleted',
    imported: 'noticeImported',
    importedWithSkipped: 'noticeImportedSkipped'
  };

  function isBroadRule(rule) {
    var conditions = rule && rule.conditions ? rule.conditions : {};
    if (isShellTool(rule && rule.tool) && !(Array.isArray(conditions.path) && conditions.path.length > 0)) {
      return true;
    }
    var hasConditions = false;
    var keys = ['action', 'path', 'target', 'command'];
    for (var i = 0; i < keys.length; i += 1) {
      var values = conditions[keys[i]];
      if (!Array.isArray(values) || values.length === 0) continue;
      hasConditions = true;
      if (keys[i] === 'command') continue;
      for (var j = 0; j < values.length; j += 1) {
        if (/[*?]/.test(String(values[j]))) return true;
      }
    }
    return !hasConditions;
  }

  function matchesQuery(text, query) {
    var needle = String(query || '').trim().toLowerCase();
    if (!needle) return true;
    return String(text || '').toLowerCase().indexOf(needle) >= 0;
  }

  function ruleSearchText(rule) {
    var parts = [rule.title, rule.tool];
    if (Array.isArray(rule.modes)) parts = parts.concat(rule.modes);
    var conditions = rule.conditions ? rule.conditions : {};
    ['action', 'path', 'target', 'command'].forEach(function (key) {
      if (Array.isArray(conditions[key])) parts = parts.concat(conditions[key]);
    });
    return parts.filter(function (part) { return part !== undefined && part !== null && part !== ''; }).join(' ');
  }

  function requestSearchText(item) {
    return [
      item.tool, item.mode, item.action, item.path, item.target, item.command,
      item.justification, item.reason, item.ruleTitle, item.outcome, item.source
    ].filter(function (part) { return part !== undefined && part !== null && part !== ''; }).join(' ');
  }

  function sortedValues(value) {
    return Array.isArray(value) ? value.slice().sort() : [];
  }

  function suggestionKeyOf(item) {
    var suggestion = item && item.suggestion ? item.suggestion : null;
    if (!suggestion || typeof suggestion.tool !== 'string') {
      return item && item.key ? 'key:' + item.key : '';
    }
    var conditions = suggestion.conditions ? suggestion.conditions : {};
    return JSON.stringify([
      suggestion.tool,
      sortedValues(suggestion.modes),
      sortedValues(conditions.action),
      sortedValues(conditions.path),
      sortedValues(conditions.target),
      sortedValues(conditions.command)
    ]);
  }

  function groupRequests(items) {
    var groups = [];
    var seen = new Map();
    items.forEach(function (item) {
      var key = suggestionKeyOf(item);
      var group = seen.get(key);
      if (!group) {
        group = { item: item, count: 0, items: [] };
        seen.set(key, group);
        groups.push(group);
      }
      group.items.push(item);
      group.count += 1;
    });
    return groups;
  }

  function requestGroupMatches(group, query) {
    return group.items.some(function (item) {
      return matchesQuery(requestSearchText(item), query);
    });
  }

  function groupRepresentative(group, query) {
    if (String(query || '').trim()) {
      for (var index = 0; index < group.items.length; index += 1) {
        if (matchesQuery(requestSearchText(group.items[index]), query)) return group.items[index];
      }
    }
    return group.item;
  }

  function groupOutcomeSummary(members, t) {
    if (!members || members.length < 2) return '';
    var counts = {};
    var order = [];
    members.forEach(function (member) {
      var label = outcomeOf(member, t).label;
      if (!Object.prototype.hasOwnProperty.call(counts, label)) {
        counts[label] = 0;
        order.push(label);
      }
      counts[label] += 1;
    });
    if (order.length < 2) return '';
    return order.map(function (label) { return label + ' ×' + counts[label]; }).join(' · ');
  }

  function emptyDraft() {
    return { id: null, title: '', tool: '', mode: '', action: '', path: '', target: '', command: '', enabled: true };
  }

  var formSequence = 0;

  function materializeDraft(draft) {
    formSequence += 1;
    var next = {};
    Object.keys(draft).forEach(function (key) { next[key] = draft[key]; });
    next._formKey = 'form-' + formSequence;
    return next;
  }

  function draftFromRule(rule) {
    var conditions = rule && rule.conditions ? rule.conditions : {};
    var modes = rule && Array.isArray(rule.modes) ? rule.modes : [];
    return {
      id: rule ? rule.id : null,
      title: rule && typeof rule.title === 'string' ? rule.title : '',
      tool: rule && typeof rule.tool === 'string' ? rule.tool : '',
      mode: modes.length > 0 ? modes[0] : '',
      action: Array.isArray(conditions.action) ? conditions.action.join('\n') : '',
      path: Array.isArray(conditions.path) ? conditions.path.join('\n') : '',
      target: Array.isArray(conditions.target) ? conditions.target.join('\n') : '',
      command: Array.isArray(conditions.command) && conditions.command.length > 0 ? String(conditions.command[0]) : '',
      enabled: !rule || rule.enabled !== false
    };
  }

  function viewFromSuggestion(item) {
    var suggestion = item && item.suggestion ? item.suggestion : {};
    var conditions = suggestion.conditions ? suggestion.conditions : {};
    var modes = Array.isArray(suggestion.modes) ? suggestion.modes : [];
    return {
      id: null,
      title: typeof suggestion.title === 'string' ? suggestion.title : (item && item.tool) || '',
      tool: typeof suggestion.tool === 'string' ? suggestion.tool : (item && item.tool) || '',
      mode: modes.length > 0 ? modes[0] : '',
      action: Array.isArray(conditions.action) ? conditions.action.join('\n') : '',
      path: Array.isArray(conditions.path) ? conditions.path.join('\n') : '',
      target: Array.isArray(conditions.target) ? conditions.target.join('\n') : '',
      command: Array.isArray(conditions.command) && conditions.command.length > 0 ? String(conditions.command[0]) : '',
      enabled: true
    };
  }

  function outcomeOf(item, t) {
    if (item && item.auto) return { label: t('outcomeAuto'), className: 'pw-badge-ok' };
    var outcome = item && item.outcome;
    if (outcome === 'allowed-once') return { label: t('outcomeAllowed'), className: 'pw-badge-ok' };
    if (outcome === 'rejected') return { label: t('outcomeRejected'), className: 'pw-badge-error' };
    if (outcome === 'cancelled') return { label: t('outcomeCancelled'), className: 'pw-badge-warn' };
    if (outcome === 'unavailable') return { label: t('outcomeUnavailable'), className: 'pw-badge-warn' };
    if (outcome === 'pending') return { label: t('outcomePending'), className: 'pw-badge-idle' };
    return { label: t('outcomeUnknown'), className: 'pw-badge-idle' };
  }

  function chip(label, value) {
    var text = String(value);
    return { label: label, value: text };
  }

  function Toggle(props) {
    return React.createElement('button', {
      type: 'button',
      role: 'switch',
      className: 'pw-switch',
      'aria-checked': props.checked ? 'true' : 'false',
      'aria-label': props.label,
      disabled: props.disabled === true,
      onClick: function () {
        if (props.disabled !== true && props.onChange) props.onChange();
      }
    }, React.createElement('span', { className: 'pw-switch-knob', 'aria-hidden': 'true' }));
  }

  function NavIcon(props) {
    var size = props && typeof props.size === 'number' ? props.size : 16;
    var active = Boolean(props && props.active);
    return React.createElement('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true',
      style: { display: 'block', opacity: active ? 1 : 0.8 }
    },
      React.createElement('path', {
        d: 'M12 3 5.5 5.6v5.2c0 4 2.6 7.2 6.5 9 3.9-1.8 6.5-5 6.5-9V5.6L12 3Z',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round'
      }),
      React.createElement('path', {
        d: 'm8.9 11.9 2.1 2.1 4.2-4.4',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round'
      })
    );
  }

  function RuleForm(props) {
    var t = props.t;
    var statePair = React.useState(props.initial || emptyDraft());
    var draft = statePair[0];
    var setDraft = statePair[1];
    var errorPair = React.useState('');
    var validation = errorPair[0];
    var setValidation = errorPair[1];
    var titleRef = React.useRef(null);
    var previewPair = React.useState(null);
    var preview = previewPair[0];
    var setPreview = previewPair[1];
    var previewLoadingPair = React.useState(false);
    var previewLoading = previewLoadingPair[0];
    var setPreviewLoading = previewLoadingPair[1];
    var previewErrorPair = React.useState('');
    var previewError = previewErrorPair[0];
    var setPreviewError = previewErrorPair[1];
    var previewSequence = React.useRef(0);

    React.useEffect(function () {
      if (titleRef.current) {
        try { titleRef.current.focus(); } catch (error) { /* noop */ }
      }
    }, []);

    React.useEffect(function () {
      var tool = String(draft.tool || '').trim();
      if (!tool || typeof props.onPreview !== 'function') {
        previewSequence.current += 1;
        setPreview(null);
        setPreviewError('');
        setPreviewLoading(false);
        return undefined;
      }
      var attempt = previewSequence.current + 1;
      previewSequence.current = attempt;
      setPreview(null);
      setPreviewError('');
      setPreviewLoading(true);
      var timer = setTimeout(function () {
        var candidate = {
          title: String(draft.title || '').trim() || tool,
          tool: tool,
          modes: draft.mode ? [draft.mode] : [],
          conditions: {
            action: splitList(draft.action),
            path: splitList(draft.path),
            target: splitList(draft.target),
            command: splitCommand(draft.command)
          },
          enabled: true
        };
        Promise.resolve().then(function () {
          return props.onPreview(candidate);
        }).then(function (response) {
          if (previewSequence.current !== attempt) return;
          setPreviewLoading(false);
          if (response && response.ok) {
            setPreview(response.value);
          } else {
            setPreview(null);
            setPreviewError(errorMessageOf(response, t));
          }
        }, function (failure) {
          if (previewSequence.current !== attempt) return;
          setPreviewLoading(false);
          setPreview(null);
          setPreviewError(String((failure && failure.message) || failure));
        });
      }, 350);
      return function () {
        clearTimeout(timer);
        previewSequence.current += 1;
      };
    }, [draft.tool, draft.mode, draft.action, draft.path, draft.target, draft.command]);

    function update(key, value) {
      setDraft(function (current) {
        var next = {};
        Object.keys(current).forEach(function (name) { next[name] = current[name]; });
        next[key] = value;
        return next;
      });
    }

    function submit(event) {
      if (event) event.preventDefault();
      var title = String(draft.title || '').trim();
      var tool = String(draft.tool || '').trim();
      if (!title) { setValidation(t('validationTitle')); return; }
      if (!tool) { setValidation(t('validationTool')); return; }
      setValidation('');
      props.onSubmit({
        id: draft.id || null,
        title: title,
        tool: tool,
        modes: draft.mode ? [draft.mode] : [],
        conditions: {
          action: splitList(draft.action),
          path: splitList(draft.path),
          target: splitList(draft.target),
          command: splitCommand(draft.command)
        },
        enabled: draft.enabled !== false
      });
    }

    var knownModes = Array.isArray(props.modes) && props.modes.length > 0 ? props.modes.slice() : ['workspace-write', 'danger-full-access'];
    if (draft.mode && knownModes.indexOf(draft.mode) < 0) knownModes.unshift(draft.mode);

    function field(id, label, value, placeholder, onChange, full) {
      return React.createElement('label', { className: 'pw-field' + (full ? ' pw-field-full' : ''), htmlFor: id },
        React.createElement('span', null, label),
        React.createElement('input', {
          id: id,
          className: 'pw-input',
          type: 'text',
          value: value,
          placeholder: placeholder,
          onChange: function (event) { onChange(event.target.value); }
        })
      );
    }

    function area(id, label, value, placeholder, onChange) {
      return React.createElement('label', { className: 'pw-field', htmlFor: id },
        React.createElement('span', null, label),
        React.createElement('textarea', {
          id: id,
          className: 'pw-input pw-textarea',
          rows: 2,
          value: value,
          placeholder: placeholder,
          onChange: function (event) { onChange(event.target.value); }
        })
      );
    }

    var conditionKeys = ['action', 'path', 'target'];
    var hasConditions = splitCommand(draft.command).length > 0
      || conditionKeys.some(function (key) { return splitList(draft[key]).length > 0; });
    var hasWildcard = conditionKeys.some(function (key) {
      return splitList(draft[key]).some(function (value) { return /[*?]/.test(value); });
    });
    var lacksWorkdir = isShellTool(draft.tool) && splitList(draft.path).length === 0;
    var toolOptions = Array.isArray(props.toolOptions) ? props.toolOptions : [];
    var previewText = t('previewHint');
    if (String(draft.tool || '').trim()) {
      if (previewLoading) previewText = t('previewLoading');
      else if (previewError) previewText = t('previewError', { msg: previewError });
      else if (preview) {
        if (preview.total === 0) previewText = t('previewEmpty');
        else if (preview.count === 0) previewText = t('previewNoMatch');
        else previewText = t('previewMatch', { n: preview.count, total: preview.total });
        if (preview.historyUnavailable || preview.historyError) {
          previewText += ' ' + t('previewHistoryLimited');
        }
      }
    }

    return React.createElement('form', { className: 'pw-form', onSubmit: submit },
      React.createElement('h3', { className: 'pw-form-title' }, draft.id ? t('formEdit') : t('formNew')),
      React.createElement('div', { className: 'pw-form-grid' },
        React.createElement('label', { className: 'pw-field', htmlFor: 'pw-rule-title' },
          React.createElement('span', null, t('ruleTitle')),
          React.createElement('input', {
            id: 'pw-rule-title', ref: titleRef, className: 'pw-input', type: 'text',
            value: draft.title, placeholder: t('ruleTitlePlaceholder'),
            onChange: function (event) { update('title', event.target.value); }
          })
        ),
        React.createElement('label', { className: 'pw-field', htmlFor: 'pw-rule-tool' },
          React.createElement('span', null, t('ruleTool')),
          React.createElement('input', {
            id: 'pw-rule-tool', className: 'pw-input', type: 'text',
            value: draft.tool, placeholder: t('ruleToolPlaceholder'), list: 'pw-rule-tools',
            onChange: function (event) { update('tool', event.target.value); }
          }),
          React.createElement('datalist', { id: 'pw-rule-tools' },
            toolOptions.map(function (tool) {
              return React.createElement('option', { key: tool, value: tool });
            })
          )
        ),
        React.createElement('label', { className: 'pw-field', htmlFor: 'pw-rule-mode' },
          React.createElement('span', null, t('ruleMode')),
          React.createElement('select', {
            id: 'pw-rule-mode', className: 'pw-select', value: draft.mode,
            onChange: function (event) { update('mode', event.target.value); }
          },
            React.createElement('option', { value: '' }, t('ruleModeAny')),
            knownModes.map(function (mode) {
              return React.createElement('option', { key: mode, value: mode }, mode);
            })
          )
        ),
        React.createElement('div', { className: 'pw-field' }),
        area('pw-rule-action', t('ruleAction'), draft.action, t('ruleActionPlaceholder'), function (value) { update('action', value); }),
        area('pw-rule-path', t('rulePath'), draft.path, t('rulePathPlaceholder'), function (value) { update('path', value); }),
        area('pw-rule-target', t('ruleTarget'), draft.target, t('ruleTargetPlaceholder'), function (value) { update('target', value); }),
        area('pw-rule-command', t('ruleCommand'), draft.command, t('ruleCommandPlaceholder'), function (value) { update('command', value); }),
        React.createElement('p', { className: 'pw-form-hint' }, t('ruleConditionHint'))
      ),
      !hasConditions
        ? React.createElement('p', { className: 'pw-form-warning', role: 'status' }, t('ruleBroadWarning'))
        : hasWildcard
          ? React.createElement('p', { className: 'pw-form-warning', role: 'status' }, t('ruleWildcardWarning'))
          : null,
      lacksWorkdir
        ? React.createElement('p', { className: 'pw-form-warning', role: 'status' }, t('ruleWorkdirWarning'))
        : null,
      validation ? React.createElement('p', { className: 'pw-validation', role: 'alert' }, validation) : null,
      React.createElement('p', { className: 'pw-preview', role: 'status' }, previewText),
      React.createElement('div', { className: 'pw-form-actions' },
        React.createElement('label', { className: 'pw-check' },
          React.createElement('input', {
            type: 'checkbox', checked: draft.enabled !== false,
            onChange: function (event) { update('enabled', event.target.checked); }
          }),
          React.createElement('span', null, t('ruleEnabled'))
        ),
        React.createElement('div', { className: 'pw-form-buttons' },
          React.createElement('button', {
            type: 'button', className: 'pw-btn', disabled: props.busy,
            onClick: function () { props.onCancel(); }
          }, t('cancel')),
          React.createElement('button', {
            type: 'submit', className: 'pw-btn pw-btn-primary', disabled: props.busy
          }, props.busy ? t('saving') : t('save'))
        )
      )
    );
  }

  function RuleRow(props) {
    var rule = props.rule;
    var t = props.t;
    var confirmPair = React.useState(false);
    var confirming = confirmPair[0];
    var setConfirming = confirmPair[1];

    React.useEffect(function () {
      if (!confirming) return undefined;
      var timer = setTimeout(function () { setConfirming(false); }, 3200);
      return function () { clearTimeout(timer); };
    }, [confirming]);

    var conditions = rule.conditions ? rule.conditions : {};
    var chips = [chip(t('ruleToolLabel'), rule.tool)];
    var modes = Array.isArray(rule.modes) && rule.modes.length > 0 ? rule.modes : [];
    chips.push(chip(t('ruleModeLabel'), modes.length > 0 ? modes.join(', ') : t('ruleModeAny')));
    var labels = [
      ['action', t('ruleActionLabel')],
      ['path', t('rulePathLabel')],
      ['target', t('ruleTargetLabel')],
      ['command', t('ruleCommandLabel')]
    ];
    var hasConditions = false;
    labels.forEach(function (entry) {
      var values = conditions[entry[0]];
      if (Array.isArray(values) && values.length > 0) {
        hasConditions = true;
        chips.push(chip(entry[1], values.join(', ')));
      }
    });
    var broad = isBroadRule(rule);

    return React.createElement('div', { className: 'pw-rule' },
      React.createElement(Toggle, {
        checked: rule.enabled !== false,
        label: rule.title,
        disabled: props.busy || props.locked === true,
        onChange: function () { props.onToggle(rule); }
      }),
      React.createElement('div', { className: 'pw-rule-main' },
        React.createElement('div', { className: 'pw-rule-title' },
          rule.title,
          broad
            ? React.createElement('span', { className: 'pw-badge pw-badge-warn pw-badge-inline' }, t('broadBadge'))
            : null
        ),
        React.createElement('div', { className: 'pw-chips' },
          chips.map(function (entry) {
            return React.createElement('span', { className: 'pw-chip', key: entry.label + ':' + entry.value },
              React.createElement('span', { className: 'pw-chip-label' }, entry.label),
              React.createElement('span', { className: 'pw-chip-value', title: entry.value }, entry.value)
            );
          }),
          !hasConditions ? React.createElement('span', { className: 'pw-muted' }, t('ruleNoConditions')) : null
        )
      ),
      React.createElement('div', { className: 'pw-rule-side' },
        rule.hits > 0 ? React.createElement('span', { className: 'pw-hits' }, t('ruleHits', { n: rule.hits })) : null,
        React.createElement('span', { className: 'pw-sr', 'aria-live': 'polite' },
          confirming ? t('confirmRemove') : ''
        ),
        React.createElement('button', {
          type: 'button', className: 'pw-btn pw-btn-small', disabled: props.busy || props.locked === true,
          onClick: function () { props.onEdit(rule); }
        }, t('edit')),
        React.createElement('button', {
          type: 'button', className: 'pw-btn pw-btn-small pw-btn-danger', disabled: props.busy || props.locked === true,
          onClick: function () {
            if (confirming) props.onDelete(rule);
            else setConfirming(true);
          }
        }, confirming ? t('confirmRemove') : t('remove'))
      )
    );
  }

  function RequestRow(props) {
    var item = props.item;
    var t = props.t;
    var chips = [];
    if (item.mode) chips.push(chip(t('ruleModeLabel'), item.mode));
    if (item.action) chips.push(chip(t('ruleActionLabel'), item.action));
    if (item.path) chips.push(chip(t('rulePathLabel'), item.path));
    if (item.target) chips.push(chip(t('ruleTargetLabel'), item.target));
    if (item.command) chips.push(chip(t('ruleCommandLabel'), item.command));
    var fullReason = typeof item.reason === 'string' ? item.reason : '';
    var reasonText = item.justification || strippedReason(fullReason);
    var outcome = outcomeOf(item, t);
    var covered = item.coveredBy;
    var coveredLabel = props.masterEnabled === false ? t('inWhitelistPaused') : t('inWhitelist');
    var outcomeSummary = props.members ? groupOutcomeSummary(props.members, t) : '';

    return React.createElement('div', { className: 'pw-req' },
      React.createElement('div', { className: 'pw-req-main' },
        React.createElement('div', { className: 'pw-req-head' },
          React.createElement('span', { className: 'pw-tool' }, item.tool),
          props.repeatCount > 1
            ? React.createElement('span', { className: 'pw-chip pw-chip-muted' }, t('requestRepeat', { n: props.repeatCount }))
            : null,
          item.source === 'history'
            ? React.createElement('span', { className: 'pw-chip pw-chip-muted' }, t('sourceHistory'))
            : null,
          chips.map(function (entry) {
            return React.createElement('span', { className: 'pw-chip', key: entry.label + ':' + entry.value },
              React.createElement('span', { className: 'pw-chip-label' }, entry.label),
              React.createElement('span', { className: 'pw-chip-value', title: entry.value }, entry.value)
            );
          }),
          React.createElement('span', { className: 'pw-req-time' }, formatTime(item.time))
        ),
        reasonText || fullReason
          ? React.createElement('div', null,
              reasonText
                ? React.createElement('div', { className: 'pw-req-reason', title: fullReason || reasonText },
                    React.createElement('span', { className: 'pw-req-reason-label' }, t('requestJustification') + ': '),
                    reasonText)
                : null,
              fullReason && fullReason.length > 160
                ? React.createElement('details', { className: 'pw-details' },
                    React.createElement('summary', null, t('details')),
                    React.createElement('pre', { className: 'pw-details-text' }, fullReason))
                : null
            )
          : null,
        outcomeSummary
          ? React.createElement('div', { className: 'pw-req-outcomes' },
              t('groupOutcomeSummary', { summary: outcomeSummary }))
          : null
      ),
      React.createElement('div', { className: 'pw-req-side' },
        React.createElement('span', { className: 'pw-badge ' + outcome.className }, outcome.label),
        covered
          ? React.createElement('span', { className: 'pw-badge pw-badge-ok', title: covered.title }, coveredLabel)
          : React.createElement('button', {
              type: 'button', className: 'pw-btn pw-btn-small', disabled: props.busy || props.locked === true,
              onClick: function () { props.onAdd(item); }
            }, t('addToWhitelist'))
      )
    );
  }

  window.__ModuleLoader__.load({
    id: PACKAGE_ID,
    factory: function (require) {
      React = require('react');
      h = React.createElement;

      function Page() {
        var t = tGlobal;
        var statePair = React.useState(null);
        var state = statePair[0];
        var setState = statePair[1];
        var errorPair = React.useState(null);
        var error = errorPair[0];
        var setError = errorPair[1];
        var editingPair = React.useState(null);
        var editing = editingPair[0];
        var setEditing = editingPair[1];
        var busyPair = React.useState(false);
        var busy = busyPair[0];
        var setBusy = busyPair[1];
        var refreshingPair = React.useState(false);
        var refreshing = refreshingPair[0];
        var setRefreshing = refreshingPair[1];
        var noticePair = React.useState(null);
        var notice = noticePair[0];
        var setNotice = noticePair[1];
        var ruleQueryPair = React.useState('');
        var ruleQuery = ruleQueryPair[0];
        var setRuleQuery = ruleQueryPair[1];
        var requestQueryPair = React.useState('');
        var requestQuery = requestQueryPair[0];
        var setRequestQuery = requestQueryPair[1];
        var groupSimilarPair = React.useState(true);
        var groupSimilar = groupSimilarPair[0];
        var setGroupSimilar = groupSimilarPair[1];
        var importDraftPair = React.useState(null);
        var importDraft = importDraftPair[0];
        var setImportDraft = importDraftPair[1];
        var importInputRef = React.useRef(null);
        var stateRef = React.useRef(null);
        var busyRef = React.useRef(false);
        var epochRef = React.useRef(0);

        stateRef.current = state;

        React.useEffect(function () {
          if (!notice) return undefined;
          var timer = setTimeout(function () { setNotice(null); }, 4500);
          return function () { clearTimeout(timer); };
        }, [notice]);

        function request(op, body) {
          return fetch(API_PATH, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(Object.assign({ op: op }, body || {}))
          }).then(function (response) {
            if (!response.ok) {
              return { ok: false, error: { message: 'HTTP ' + response.status } };
            }
            return response.json();
          });
        }

        function accept(response) {
          if (response && response.ok) {
            setState(response.value);
            setError(null);
            return true;
          }
          setError(t('errorPrefix') + errorMessageOf(response, t));
          return false;
        }

        React.useEffect(function () {
          var alive = true;
          function pull() {
            if (busyRef.current) return;
            var startEpoch = epochRef.current;
            request('state', {}).then(function (response) {
              if (!alive || epochRef.current !== startEpoch || busyRef.current) return;
              if (response && response.ok) {
                setState(response.value);
                if (!stateRef.current) setError(null);
              } else if (!stateRef.current) {
                setError(t('errorPrefix') + errorMessageOf(response, t));
              }
            }, function (failure) {
              if (!alive) return;
              if (!stateRef.current) {
                setError(t('errorPrefix') + String((failure && failure.message) || failure));
              }
            });
          }
          pull();
          var timer = setInterval(pull, 2500);
          return function () {
            alive = false;
            clearInterval(timer);
          };
        }, []);

        function run(op, body, done) {
          epochRef.current += 1;
          busyRef.current = true;
          setBusy(true);
          setError(null);
          setNotice(null);
          return request(op, body).then(function (response) {
            if (accept(response) && done) done(response.value);
          }, function (failure) {
            setError(t('errorPrefix') + String((failure && failure.message) || failure));
          }).then(function () {
            busyRef.current = false;
            setBusy(false);
          });
        }

        function showNotice(noticeValue) {
          if (!noticeValue) return;
          if (typeof noticeValue === 'string') {
            var key = NOTICE_KEYS[noticeValue];
            if (key) setNotice(t(key));
            return;
          }
          if (typeof noticeValue === 'object' && typeof noticeValue.code === 'string') {
            var objectKey = NOTICE_KEYS[noticeValue.code];
            if (objectKey) setNotice(t(objectKey, noticeValue.params || {}));
          }
        }

        function toggleGlobal() {
          if (!state || busy || editing || importDraft) return;
          run('setGlobalEnabled', { enabled: !state.enabled });
        }

        function toggleRule(rule) {
          if (busy || editing || importDraft) return;
          run('setRuleEnabled', { id: rule.id, enabled: !(rule.enabled !== false) });
        }

        function deleteRule(rule) {
          if (busy || editing || importDraft) return;
          run('deleteRule', { id: rule.id }, function (value) { showNotice(value && value.notice); });
        }

        function submitRule(draft) {
          if (busy) return;
          var rule = {
            title: draft.title,
            tool: draft.tool,
            modes: draft.modes,
            conditions: draft.conditions,
            enabled: draft.enabled !== false
          };
          var body = draft.id ? { id: draft.id, rule: rule } : { rule: rule };
          run(draft.id ? 'updateRule' : 'addRule', body, function (value) {
            setEditing(null);
            showNotice(value && value.notice);
          });
        }

        function refreshHistory() {
          if (refreshing || busy || editing || importDraft) return;
          setRefreshing(true);
          run('refreshHistory', {}).then(function () { setRefreshing(false); });
        }

        function addFromRequest(item) {
          if (busy || editing || importDraft) return;
          setEditing(materializeDraft(viewFromSuggestion(item)));
        }

        function openEditor(draft) {
          if (busy || editing || importDraft) return;
          setEditing(materializeDraft(draft));
        }

        function previewRule(rule) {
          return request('previewRule', { rule: rule });
        }

        function exportRules() {
          if (!state || !state.rules.length || busy) return;
          try {
            var payload = {
              format: 'dsh-permission-whitelist/rules',
              version: 1,
              exportedAt: new Date().toISOString(),
              rules: state.rules.map(function (rule) {
                return {
                  title: rule.title,
                  tool: rule.tool,
                  modes: rule.modes,
                  conditions: rule.conditions
                };
              })
            };
            var blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' });
            var url = URL.createObjectURL(blob);
            var link = document.createElement('a');
            link.href = url;
            link.download = 'dsh-permission-whitelist-rules.json';
            link.click();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            setNotice(t('noticeExported', { n: state.rules.length }));
          } catch (failure) {
            setError(t('errorPrefix') + String((failure && failure.message) || failure));
          }
        }

        function triggerImport() {
          if (busy || editing || importDraft) return;
          if (importInputRef.current) {
            importInputRef.current.value = '';
            importInputRef.current.click();
          }
        }

        function handleImportFile(event) {
          var file = event.target.files && event.target.files[0];
          event.target.value = '';
          if (!file) return;
          if (file.size > 512 * 1024) {
            setError(t('errorPrefix') + t('importFileTooLarge'));
            return;
          }
          file.text().then(function (text) {
            var parsed = JSON.parse(String(text).replace(/^\uFEFF/, ''));
            var rules = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.rules) ? parsed.rules : null);
            if (!rules) throw new Error('invalid import shape');
            setImportDraft({ fileName: file.name, rules: rules, mode: 'merge' });
            setError(null);
          }).catch(function () {
            setError(t('errorPrefix') + t('importInvalidFile'));
          });
        }

        function confirmImport() {
          if (busy || !importDraft) return;
          run('importRules', { rules: importDraft.rules, mode: importDraft.mode }, function (value) {
            setImportDraft(null);
            setRuleQuery('');
            showNotice(value && value.notice);
          });
        }

        if (!state) {
          return h('div', { className: 'pw-root' },
            h('style', null, CSS),
            h('div', { className: 'pw-page' },
              error
                ? h('div', { className: 'pw-error', role: 'alert' }, error)
                : h('div', { className: 'pw-card pw-loading pw-muted', role: 'status', 'aria-live': 'polite' }, t('loading'))
            )
          );
        }

        var history = state.history || {};
        var toolOptions = [];
        var seenTools = {};
        state.rules.concat(state.recent).forEach(function (entry) {
          if (!entry || typeof entry.tool !== 'string' || !entry.tool || seenTools[entry.tool]) return;
          seenTools[entry.tool] = true;
          toolOptions.push(entry.tool);
        });
        var locked = Boolean(editing) || Boolean(importDraft);
        var filteredRules = state.rules.filter(function (rule) {
          return matchesQuery(ruleSearchText(rule), ruleQuery);
        });
        var requestGroups;
        if (groupSimilar) {
          requestGroups = groupRequests(state.recent)
            .filter(function (group) { return requestGroupMatches(group, requestQuery); })
            .map(function (group) {
              return {
                item: groupRepresentative(group, requestQuery),
                count: group.count,
                members: group.items
              };
            });
        } else {
          requestGroups = state.recent
            .filter(function (item) { return matchesQuery(requestSearchText(item), requestQuery); })
            .map(function (item) { return { item: item, count: 1, members: [item] }; });
        }
        return h('div', { className: 'pw-root' },
          h('style', null, CSS),
          h('div', { className: 'pw-page' },
            h('header', { className: 'pw-head' },
              h('div', { className: 'pw-head-text' },
                h('h1', { className: 'pw-h1' }, t('docTitle')),
                h('p', { className: 'pw-sub' }, t('subtitle')),
                h('p', { className: 'pw-muted pw-scope' }, t('scope'))
              ),
              h('div', { className: 'pw-master-card' },
                h('div', { className: 'pw-master-text' },
                  h('div', { className: 'pw-master-title' }, t('master')),
                  h('div', { className: 'pw-muted' }, state.enabled ? t('masterOn') : t('masterOff'))
                ),
                h(Toggle, {
                  checked: state.enabled, label: t('master'),
                  disabled: busy || Boolean(editing) || Boolean(importDraft), onChange: toggleGlobal
                })
              )
            ),
            error ? h('div', { className: 'pw-error', role: 'alert' }, error) : null,
            notice ? h('div', { className: 'pw-notice', role: 'status' }, notice) : null,
            h('section', { className: 'pw-card' },
              h('div', { className: 'pw-section-head' },
                h('div', null,
                  h('h2', { className: 'pw-section-title' }, t('rulesTitle')),
                  h('p', { className: 'pw-muted pw-section-hint' }, t('rulesHint'))
                ),
                h('div', { className: 'pw-head-actions' },
                  h('button', {
                    type: 'button', className: 'pw-btn pw-btn-primary',
                    disabled: busy || Boolean(editing) || Boolean(importDraft),
                    onClick: function () { openEditor(emptyDraft()); }
                  }, t('addRule')),
                  h('button', {
                    type: 'button', className: 'pw-btn',
                    disabled: busy || Boolean(editing) || Boolean(importDraft),
                    onClick: triggerImport
                  }, t('importRules')),
                  h('button', {
                    type: 'button', className: 'pw-btn',
                    disabled: busy || Boolean(editing) || Boolean(importDraft) || state.rules.length === 0,
                    onClick: exportRules
                  }, t('exportRules'))
                )
              ),
              h('input', {
                ref: importInputRef, type: 'file', accept: '.json,application/json',
                style: { display: 'none' }, onChange: handleImportFile
              }),
              importDraft
                ? h('div', { className: 'pw-form' },
                    h('h3', { className: 'pw-form-title' }, t('importTitle')),
                    h('p', { className: 'pw-muted' }, t('importSummary', { file: importDraft.fileName, n: importDraft.rules.length })),
                    h('div', { className: 'pw-import-options' },
                      h('label', { className: 'pw-check' },
                        h('input', {
                          type: 'radio', name: 'pw-import-mode',
                          checked: importDraft.mode === 'merge',
                          onChange: function () {
                            setImportDraft(function (current) {
                              return current ? Object.assign({}, current, { mode: 'merge' }) : current;
                            });
                          }
                        }),
                        h('span', null, t('importMerge'))
                      ),
                      h('label', { className: 'pw-check' },
                        h('input', {
                          type: 'radio', name: 'pw-import-mode',
                          checked: importDraft.mode === 'replace',
                          onChange: function () {
                            setImportDraft(function (current) {
                              return current ? Object.assign({}, current, { mode: 'replace' }) : current;
                            });
                          }
                        }),
                        h('span', null, t('importReplace'))
                      )
                    ),
                    importDraft.mode === 'replace'
                      ? h('p', { className: 'pw-form-warning' }, t('importReplaceWarning', { n: state.rules.length }))
                      : null,
                    h('p', { className: 'pw-muted pw-import-note' }, t('importSafeNote')),
                    h('div', { className: 'pw-form-actions' },
                      h('div', { className: 'pw-form-buttons' },
                        h('button', {
                          type: 'button', className: 'pw-btn', disabled: busy,
                          onClick: function () { setImportDraft(null); }
                        }, t('cancel')),
                        h('button', {
                          type: 'button', className: 'pw-btn pw-btn-primary', disabled: busy,
                          onClick: confirmImport
                        }, busy ? t('importing') : t('importConfirm'))
                      )
                    )
                  )
                : null,
              editing
                ? h(RuleForm, {
                    key: editing._formKey || editing.id || 'new',
                    t: t,
                    initial: editing,
                    modes: state.serverModes,
                    toolOptions: toolOptions,
                    busy: busy,
                    onPreview: previewRule,
                    onCancel: function () { setEditing(null); },
                    onSubmit: submitRule
                  })
                : null,
              state.rules.length > 0
                ? h('div', { className: 'pw-toolbar' },
                    h('input', {
                      className: 'pw-input pw-search', type: 'search',
                      'aria-label': t('searchRulesPlaceholder'),
                      placeholder: t('searchRulesPlaceholder'),
                      value: ruleQuery,
                      onChange: function (event) { setRuleQuery(event.target.value); }
                    })
                  )
                : null,
              !state.enabled
                ? h('div', { className: 'pw-note pw-note-warn' }, t('pausedHint'))
                : null,
              state.rules.length === 0
                ? h('div', { className: 'pw-empty' }, t('rulesEmpty'))
                : filteredRules.length === 0
                  ? h('div', { className: 'pw-empty' }, t('noMatchingRules'))
                  : h('div', { className: 'pw-rule-list' },
                      filteredRules.map(function (rule) {
                        return h(RuleRow, {
                          key: rule.id,
                          t: t,
                          rule: rule,
                          busy: busy,
                          locked: locked,
                          onToggle: toggleRule,
                          onEdit: function (target) { openEditor(draftFromRule(target)); },
                          onDelete: deleteRule
                        });
                      })
                    )
            ),
            h('section', { className: 'pw-card' },
              h('div', { className: 'pw-section-head' },
                h('div', null,
                  h('h2', { className: 'pw-section-title' }, t('recentTitle')),
                  h('p', { className: 'pw-muted pw-section-hint' }, t('recentHint'))
                ),
                h('button', {
                  type: 'button', className: 'pw-btn',
                  disabled: refreshing || busy || Boolean(editing) || Boolean(importDraft),
                  onClick: refreshHistory
                }, refreshing ? t('historyLoading') : t('refresh'))
              ),
              state.recent.length > 0
                ? h('div', { className: 'pw-toolbar' },
                    h('input', {
                      className: 'pw-input pw-search', type: 'search',
                      'aria-label': t('searchRequestsPlaceholder'),
                      placeholder: t('searchRequestsPlaceholder'),
                      value: requestQuery,
                      onChange: function (event) { setRequestQuery(event.target.value); }
                    }),
                    h('label', { className: 'pw-check', title: t('groupSimilarHint') },
                      h('input', {
                        type: 'checkbox', checked: groupSimilar,
                        onChange: function (event) { setGroupSimilar(event.target.checked); }
                      }),
                      h('span', null, t('groupSimilar'))
                    )
                  )
                : null,
              history.unavailable
                ? h('div', { className: 'pw-note' }, t('historyUnavailable'))
                : null,
              history.error
                ? h('div', { className: 'pw-error pw-error-inline', role: 'alert' }, t('historyError', { msg: history.error }))
                : null,
              history.loading
                ? h('div', { className: 'pw-note', role: 'status' }, t('recentLoading'))
                : null,
              state.recent.length === 0 && !history.loading && !history.unavailable && !history.error
                ? h('div', { className: 'pw-empty' }, t('recentEmpty'))
                : state.recent.length > 0 && requestGroups.length === 0
                  ? h('div', { className: 'pw-empty' }, t('noMatchingRequests'))
                  : state.recent.length > 0
                  ? h('div', { className: 'pw-req-list' },
                      requestGroups.map(function (group) {
                        return h(RequestRow, {
                          key: group.item.key,
                          t: t,
                          item: group.item,
                          repeatCount: group.count,
                          members: group.members,
                          busy: busy,
                          locked: locked,
                          masterEnabled: state.enabled,
                          onAdd: addFromRequest
                        });
                      })
                    )
                  : null
            ),
            h('footer', { className: 'pw-footer' },
              h('div', { className: 'pw-note pw-note-warn' }, t('legalHint')),
              h('div', { className: 'pw-muted' }, t('footerNote')),
              h('div', { className: 'pw-path' },
                h('span', null, t('libraryPath') + ': '),
                h('code', null, state.libraryPath)
              ),
              state.profile
                ? h('div', { className: 'pw-path' },
                    h('span', null, t('profile') + ': '),
                    h('code', null, state.profile)
                  )
                : null
            )
          )
        );
      }

      var tGlobal = null;

      return {
        inject: ['slots', 'locale'],
        apply: function (ctx) {
          tGlobal = ctx.locale.bind(NS);
          ctx.effect(function () {
            return ctx.locale.register(NS, { zh: zh, en: en });
          }, 'permission-whitelist: dictionaries');

          ctx.effect(function () {
            return ctx.slots.inject('main', function () {
              return ctx.slots.register({ name: 'main', key: PANEL_ID }, Page);
            });
          }, 'permission-whitelist: main page');

          ctx.effect(function () {
            return ctx.slots.inject('sidebar.panellist', function () {
              return ctx.slots.register({
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 30,
                label: function () { return tGlobal ? tGlobal('nav') : 'Permission whitelist'; }
              }, NavIcon);
            });
          }, 'permission-whitelist: sidebar entry');
        }
      };
    }
  });
})();
