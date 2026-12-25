# 权限白名单

提前审核哪些审批可以自动通过。命中已启用规则的请求会直接放行，并照常写入会话的审批审计记录；没有命中的请求仍然弹给你确认。

> **风险与法律声明**：本插件会在命中你启用的规则时，未经人工确认自动放行权限审批；规则设置不当可能让代理获得更宽的文件和命令权限，甚至修改 DSH 配置。本插件按“现状”提供，不作任何担保。**下载、安装、启用或使用本插件，即表示你已阅读、理解并同意 [风险与法律声明](LEGAL.md)。** 如不同意，请勿安装或使用。
>
> **Risk & legal notice (English summary):** This plugin automatically approves matching permission requests without prompting; misconfigured rules can widen the agent's access. It is provided “as is” without warranty. By downloading, installing, enabling, or using it, you acknowledge and agree to the full [Risk & Legal Notice](LEGAL.md). If you do not agree, do not use it.

## 安装

需要 DeepSeek Harness `^0.3.0-rc.2`（在 0.3.0-rc.2 上开发和验证）。

源码仓库：[github.com/CRYUIW/dsh-permission-whitelist](https://github.com/CRYUIW/dsh-permission-whitelist)

1. 解压整个文件夹，不要只拷出其中某个文件。
2. 在 DSH 的插件管理页添加本地插件目录，选中这个文件夹；启用后刷新页面或重新打开应用。
3. 左栏出现盾牌图标「权限白名单」即可使用。

也可以使用 GitHub 源码地址 `https://github.com/CRYUIW/dsh-permission-whitelist` 安装（如果 DSH 的插件管理器支持 GitHub 源）。中文界面左栏显示「权限白名单」，英文界面显示「Permission whitelist」。

插件没有第三方依赖，也不主动访问外部网络。安装后会读取本机最近的会话记录来展示“最近审批请求”，这些数据只在本机使用；仓库/分享包里不含任何白名单规则、审批记录或会话日志。

## 功能

- **白名单规则**：新增、编辑、删除、逐条启停；页面顶部的「启用自动放行」是总开关；规则显示已放行次数。
- **最近审批请求**：从最近 12 个非子智能体会话读取最多 80 条历史请求，本次运行中的请求最多保留 120 条并实时追加；页面最多展示 120 条。可以搜索，也可以合并相似请求查看，并看到组内的结果分布。
- **快速预填**：从请求一键生成规则草稿，自动带出该请求的工具、审批级别和受支持参数（例如 `action` + `target`、精确路径，以及 bash/pwsh 的有效工作目录和完整命令）。
- **匹配预览**：编辑规则时实时显示当前条件会匹配多少条最近请求；没有附加条件、条件含通配符，或 shell 类规则没有工作目录条件时给出警告。
- **规则导入/导出**：导出只包含规则定义的 JSON；导入支持合并或替换，导入的规则一律先设为停用，由你审核后再启用。
- **本机数据**：规则、总开关和命中计数保存在 `$DSH_HOME/permission-whitelist/library.json`；插件自身代码不发起外部网络请求。

## 怎么用

1. 在左栏点盾牌图标，打开「权限白名单」。
2. 在「白名单规则」里可以搜索、新建规则、导入/导出规则。规则可以单独停用或编辑。
3. 在「最近审批请求」里翻看、搜索或合并相似请求；点「加入白名单」，确认预填的工具、审批级别和条件后保存。保存前可以看表单里的匹配预览。
4. 页面顶部的「启用自动放行」是总开关；关闭后所有审批仍然询问你。

插件不会替智能体创建或启用规则：添加、启用、停用、删除、导入/导出都只能由你在页面上完成。

## 匹配规则

一条规则必须同时满足：

- **工具**：与请求的 `toolName` 完全一致。
- **审批级别**：留空表示任意；否则需等于请求的沙箱升级目标（`workspace-write` 或 `danger-full-access`）。非沙箱升级的审批请求没有级别，只能命中“任意级别”的规则。
- **条件**（可选）：对请求所属工具调用的参数做匹配。识别的字段见下方列表。多个条件之间是“且”；同一条件多个值之间是“或”（动作、路径、目标在表单里每行一个值，不按逗号拆分）。`action`、`path`、`target` 支持 `*`/`**` 通配符；`command` 只做整条命令字符串的精确匹配（保留首尾空白和换行；`*`/`?` 按字面字符处理；可包含多行，最多 8000 个字符；不做 shell 语法解析），且只能是一条完整命令、不能拆成多个“或”值。条件留空表示只按工具和级别匹配。
- **参数来源**：只使用会话中真实工具调用事件的参数：原生调用读 `tool/call`，PTC 子调用按 `subCallId` 读 `tool/ptc-dispatch-start` / `tool/ptc-dispatch`。除用于识别 `escalate sandbox to <级别>` 前缀以补全审批级别外，`reason` 文本只用于界面显示，不会被解析成匹配条件或预填建议。读不到真实参数时视为无参数，只有不依赖条件的工具/级别规则可能命中。

命中时更具体的规则优先（条件项更多、带级别限制、值更精确的规则排在前面），所以后加的一条窄规则不会被先加的宽规则挡住。表单会在没有附加条件或条件含通配符时提示匹配范围较宽。

对于 shell 类工具（官方 `bash`/`pwsh`，以及 `ops_bash` 这类以 `_bash`/`_pwsh` 结尾的工具；参数同时带 `command` 与 `workdir`/`cwd` 的工具也按 shell 处理），`path` 条件是**有效工作目录**：显式 `workdir`/`cwd` 会按会话工作目录解析成绝对路径（去掉 `.`/`..`，统一用 `/`；Windows 会话中的 `/d/...` 会映射为 `D:/...`）；未提供时使用会话工作目录（`workingDirectory` 当前目录，取不到时用 `header.cwd`；历史记录还会处理 `workspace-root/change`）。审批级别优先取参数中合法的 `sandbox_permissions`，没有时再识别 `reason` 开头的 `escalate sandbox to <workspace-write|danger-full-access>` 前缀；其余 `reason` 文本不参与匹配。读不到真实参数或无法确定会话目录时不会生成 `path` 条件；没有 `path` 条件的 shell 规则会匹配任意工作目录，表单会警告，列表里也会标为宽范围规则。会话选择了非本地执行主机（`workingDirectory.host(session)` 非空）时也不会生成 `path` 条件，避免把本地目录误当成远程目录。

实际参与匹配的字段只有：`action`（来源 `action`）；`path`（来源 `path`、`file_path`、`file`、`filePath`；shell 类为有效工作目录，来源于显式 `workdir`/`cwd` 或会话目录）；`target`（来源 `target`）；`command`（来源 `command`、`cmd`）。其他工具参数（例如 `enabled`、`approvedBuilds`、`registry`、`justification`）不会参与匹配，也不会出现在预填条件里；任何规则都无法约束这些字段。启用规则前请确认这些参数不会让操作超出你的预期。

请求和规则里的字面路径都会展开 `~`、统一斜杠、折叠 `.`/`..` 并去掉尾斜杠；含通配符的规则路径保留其通配结构。

路径匹配在所有平台都不区分大小写（包括 Linux/macOS 等大小写敏感文件系统）；`/home/u/App` 与 `/home/u/app` 会被视为同一路径条件目标。不要把路径大小写当作隔离手段，路径条件应尽量具体。

从最近请求添加时，预填规则会带上该请求在受支持字段中实际携带的参数（包括归入 `path` 的有效工作目录和完整多行命令）。请求没有可识别参数时，只能预填工具和级别，表单会明确警告这是宽范围规则。需要放宽时可在规则表单里把路径改成通配符，或清空条件；命令条件保持整条精确匹配，不做通配符解释。

## 导入导出

- 「导出规则」下载一个 JSON，`format` 为 `dsh-permission-whitelist/rules`；只包含规则的名称、工具、级别和条件，不包含会话记录、审批请求、启停状态或命中计数。
- 「导入规则」读取由上述导出产生的 JSON（也接受只含 `rules` 数组的 JSON）。可以在“合并到现有规则”和“替换现有规则”之间选择；替换会删除现有规则，选择前会提示。
- 为了安全，导入的规则一律先设为停用，必须由你审核后逐条启用；一次最多导入 500 条。
- 导入时只接受 `title`、`tool`、`modes`、`conditions`（`enabled` 即使出现也会被忽略并强制停用）；未知字段或未知条件键会被拒绝，避免拼写错误放宽规则。
- 导入前会校验整个文件；有任何一条规则字段不合法，整个导入会被拒绝，现有规则不受影响。

## 什么时候生效

- 会话的审批策略为 `ask`（默认的 `workspace-write` 权限预设就是）时，审批服务会调用审批应答链，本插件可以命中并放行。
- 审批策略为 `never` 时，审批服务在任何监听器之前就确定拒绝；选择不询问的 Full access 预设时通常也不会产生这些升级审批。这两种情况与白名单无关。
- 规则在 Host 端匹配，作用范围是本机当前 DSH 配置下所有会话，包括本轮运行后续的会话。

## 数据

规则保存在 `$DSH_HOME/permission-whitelist/library.json`（Windows 默认 `C:\Users\<你>\.dsh\permission-whitelist\library.json`），包含规则、启停状态和命中计数。文件损坏或包含当前版本无法识别的规则时，会先把原文件保留为 `library.json.corrupt-<时间戳>` 或 `library.json.backup-<时间戳>`，再重建/写回，不会静默丢弃原文件；如果备份失败，插件会拒绝覆盖原文件并停止加载，而不是继续写回空库。

## 边界

- 只应答 `approval/request`，不改变工具的可见性、沙箱模式或审批策略本身。
- 本插件把 `approval/request` 监听器以 `prepend` 方式注册在审批应答链前列；命中规则后会直接返回 `allowed-once`，不再调用 `next()`，因此排在后面的其他插件审批监听器、额外确认或自定义审批逻辑会被跳过。未命中时才交回后续监听器。
- 审批策略为 `never` 时，DSH 在任何审批监听器之前就确定拒绝；审批策略为 `ask` 时，命中规则仍会由 DSH 正常写入 `approval/asked` / `approval/decided` 审计对（但审计日志是否完整、可用和不可篡改取决于 DSH 及运行环境）。
- 审批请求如果在会话日志里找不到真实工具调用参数（原生 `tool/call` 或 PTC 子调用事件），就视为无参数：只能命中不依赖条件的工具/级别规则，带参数条件的规则不会生效；`reason` 里的 JSON 不会被当作参数。
- 插件被停用或卸载后，不再自动放行任何审批。
- 页面只通过已认证的本机连接提供状态和规则操作，不向模型暴露修改规则的入口。

## 许可证

本插件以 MIT 许可证发布，完整条文见 [LICENSE](LICENSE)。版权归 CRYUIW 所有。

## 开发与测试

仓库自带三个不依赖第三方包的 Node 测试脚本（需要 Node.js 18+）：

```sh
npm test
```

- `test/core.test.mjs`：规则归一化、通配符匹配、规则优先级、预填建议。
- `test/host.test.mjs`：审批拦截、规则 API、导入、匹配预览和持久化。
- `test/client-static.test.mjs`：中英文案键一致性、确认样式颜色只用主题 token（没有硬编码色值）和客户端注册入口检查。

## English quick start

- Open **Permission whitelist** from the left sidebar (shield icon).
- Review recent approval requests, optionally search them or group similar ones, then choose **Add to whitelist** to pre-fill a rule. The form previews how many recent requests the rule would match.
- Rules match by exact tool, optional approval level, and conditions (`action`, `path`, `target`, `command`; one value per line for action/path/target). `action`, `path`, and `target` support `*` and `**`; for shell-like tools (official `bash`/`pwsh`, prefixed variants such as `ops_bash`, or tools carrying both a command and a workdir), `path` is the effective working directory (an explicit `workdir`/`cwd` resolved against the session cwd, or the session cwd itself; `/d/...` maps to `D:/...` on Windows sessions); `command` is exactly one full string (leading/trailing whitespace and newlines preserved, up to 8000 characters; `*`/`?` are literal). A remote execution host suppresses path conditions. More specific rules win, and command specificity is always treated as literal.
- Rule matching uses only real tool-call arguments from `tool/call` or PTC `tool/ptc-dispatch-start`/`tool/ptc-dispatch` (looked up by `subCallId`). Apart from recognizing an `escalate sandbox to <level>` prefix to fill in the approval level, `reason` is display-only; if real arguments cannot be found, no parameter conditions are generated and only tool/level rules can match.
- A shell-like rule without a path condition matches any working directory; the form warns about it and the rule list marks it as broad.
- Only those supported fields participate in matching (`action`; `path` from `path`/`file_path`/`file`/`filePath` or the effective shell working directory; `target`; `command` from `command`/`cmd`). Other tool arguments (for example `enabled`, `approvedBuilds`, `registry`, `justification`) are not constrained by any rule.
- When a rule matches, the plugin returns `allowed-once` early in the approval chain and skips later approval listeners; unmatched requests continue to the normal chain.
- Export or import rule definitions as JSON. Imported rules are always disabled until you review and enable them.
- The master switch pauses all automatic grants. Data stays local at `$DSH_HOME/permission-whitelist/library.json`.
