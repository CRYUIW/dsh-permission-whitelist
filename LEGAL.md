# 权限白名单插件——风险与法律声明 / Permission Whitelist Plugin — Risk & Legal Notice

版本 1.0｜生效日期：2026-12-16 / Version 1.0 | Effective date: December 16, 2026

本声明适用于“Permission whitelist”（权限白名单）插件及其源代码、文档和发布包（统称“本插件”），由本插件的维护者（“维护者”）发布。本插件不是 DeepSeek、DeepSeek Harness、dshmarket、awesome-dsh-plugin 或 GitHub 的官方产品，也未获其背书。
This notice applies to the “Permission Whitelist” plugin, including its source code, documentation, and release packages (collectively, the “Plugin”), published by the maintainer of the Plugin (the “Maintainer”). The Plugin is not an official product of, and is not endorsed by, DeepSeek, DeepSeek Harness, dshmarket, awesome-dsh-plugin, or GitHub.

## 中文版

### 1. 接受本声明

下载、安装、启用、配置、复制或以任何方式使用本插件，即表示你已阅读、理解并同意本声明及仓库根目录的 LICENSE 文件。如果你不同意，请不要下载、安装或使用本插件；已经安装的，请停用并删除。

若你代表组织、雇主或其他实体使用本插件，你确认你有权代表该实体接受本声明。

### 2. 插件用途与主要风险

本插件按你事先审核并启用的规则，自动应答 DeepSeek Harness（DSH）中匹配的 `approval/request`。命中规则后，相关操作可能不需要你再次确认即可继续执行，并可能以 `workspace-write` 或 `danger-full-access` 等更宽的沙箱级别运行。具体能做什么取决于被请求的工具、参数和你使用的其他插件，可能包括读写工作区外的文件、修改 DSH profile 配置、安装、启用或停用插件，或更改模型设置等。

本插件将 `approval/request` 监听器以 `prepend` 方式注册在审批应答链前列；命中规则后会直接返回 `allowed-once`，不再调用 `next()`，因此排在后面的其他插件审批监听器、额外确认或自定义审批逻辑会被跳过。未命中时才交回后续监听器，由它们决定是否以及如何向你询问。审批策略为 `never` 时，DSH 在任何审批监听器之前就确定拒绝。

规则匹配只使用会话中真实工具调用事件的参数（原生 `tool/call` 或 PTC 子调用事件）；`reason` 仅在识别开头的 `escalate sandbox to <级别>` 前缀时用于补全审批级别，其余文本仅用于展示，不会用于其他匹配或预填；找不到真实参数时按无参数处理。规则只匹配工具名、审批级别以及受支持的条件字段：`action`；`path`（`path`、`file_path`、`file`、`filePath`，shell 类工具如 bash/pwsh、ops_bash 为按会话工作目录解析后的有效工作目录）；`target`；`command`（`command`、`cmd`）。其他工具参数不会参与匹配；没有 `path` 条件的 shell 类规则会匹配任意工作目录；选择了非本地执行主机时不会生成 `path` 条件。路径匹配不区分大小写，在大小写敏感文件系统上可能把仅大小写不同的路径视为同一条件。

你理解并同意：规则配置不当、条件过宽或使用通配符、工具名写错、规则重叠、忘记关闭总开关、DSH 或其他插件升级，或审批匹配错误，都可能导致非预期操作、数据丢失或泄露、权限扩大、未经授权的访问或系统配置损坏。请只启用你充分理解的规则，并自行保留备份。

本插件仅提供规则匹配和自动放行，不替代你的独立审查、杀毒软件、备份、访问控制或任何其他安全措施。自动放行仍会由 DSH 写入审批审计记录，但日志是否完整、可用和不可篡改取决于 DSH 及运行环境，维护者不作保证。

本插件不能保证拦截所有请求、判断所有风险，也不能保证在所有 DSH 版本或配置下正常工作。

### 3. 你的责任

你应自行负责：审核规则和源码；从可信来源获取本插件并核对版本；先在非关键环境测试；做好数据和配置备份；只导入来源可信的规则文件；使用最小权限规则；随时关闭总开关或停用插件；遵守你所在司法辖区及使用场景适用的法律、合同和其他规则。

你不得使用本插件从事违法活动、侵害他人权利、绕过安全控制或未经授权访问系统。

在适用法律允许的最大范围内，使用本插件产生的风险与后果由你自行承担。维护者不对你启用白名单后发生的后续事件或损失负责，但本条受第 6 条（责任限制）约束。

### 4. 数据与隐私

就本插件自身代码而言，它不包含向外部网络发送数据的主动请求。它通过本机 DSH 的本地接口读取最近最多 12 个非子智能体会话中的审批记录（历史最多 80 条），本次运行中的请求最多保留 120 条，用于在本地页面展示“最近审批请求”（页面最多展示 120 条）；并把规则、总开关状态和命中计数保存在 `$DSH_HOME/permission-whitelist/library.json`。

这些数据保存在你的设备上，仍可能被你的 DSH、操作系统、其他插件、能够访问该设备的其他人或程序读取或处理。会话记录本身可能包含敏感信息，请在他人可接触你屏幕或设备时注意。

你主动导出的规则 JSON 只包含规则定义，不包含会话记录、审批记录或命中计数；导出文件由你自行保管和分享。

通过 GitHub、dshmarket、awesome-dsh-plugin 或其他第三方渠道下载、安装本插件时，这些第三方的数据处理适用其各自的隐私政策；它们不是本插件的一部分。

### 5. 无担保

本插件按“现状”和“现有可用”提供。在适用法律允许的最大范围内，维护者不提供任何明示或默示担保，包括对适销性、特定用途适用性、不侵权、安全性、无错误、连续可用或与特定 DSH 版本兼容的担保。维护者也没有义务为你修复错误、漏洞或兼容性问题。

### 6. 责任限制

在适用法律允许的最大范围内，对于因下载、安装、启用、配置、使用或无法使用本插件而产生的任何直接、间接、偶然、特殊、惩罚性或后果性损失（包括数据丢失、配置损坏、权限扩大、安全事件、第三方索赔、利润损失或业务中断），维护者均不承担责任，即使已被告知此类损失的可能性。

本声明的任何内容均不排除或限制适用法律下不得排除或限制的责任，例如故意或重大过失造成的责任、人身伤害责任，或你不能放弃的强制性消费者保护权利。如果本声明的任何条款被有管辖权的机关认定为无效或不可执行，不影响其余条款的效力。

### 7. 第三方

DSH、DeepSeek、dshmarket、awesome-dsh-plugin、GitHub 以及本插件使用的第三方软件、服务、名称或商标，均为其各自所有者所有。本插件与上述主体没有隶属、合作或背书关系。你对第三方软件、服务或平台的使用受其自身条款和隐私政策约束。

### 8. 知识产权与许可

本插件的源代码和文档的知识产权归维护者或相应权利人所有。第三方名称、商标和内容归各自权利人所有。本插件的使用许可适用仓库根目录的 LICENSE 文件；请在使用或分发前阅读该文件。如果仓库未随附 LICENSE 文件，则除适用法律明确允许外，未授予你任何复制、修改、分发或再许可的权利。

若本声明与 LICENSE 文件关于使用许可的规定不一致，以 LICENSE 文件为准；其他事项以本声明为准。

### 9. 声明更新

维护者可能不时更新本声明，更新后的版本将在本插件的仓库中发布。除适用法律要求外，更新自发布之日起生效；继续使用本插件即视为接受更新后的声明。重大变更维护者会尽量在仓库或 Release 说明中提示，但不另行单独通知。

### 10. 法律适用与争议

本声明的解释、适用及因本声明产生的争议，适用中华人民共和国法律（不包括冲突法规则），但不得排除你所在国家或地区法律强制赋予且不能排除的保护。相关争议提交有管辖权的法院处理。

### 11. 联系方式

如有问题、安全漏洞或授权咨询，请通过本插件仓库的 Issue 页面（https://github.com/CRYUIW/dsh-permission-whitelist/issues）联系维护者。请勿在公开 Issue 中披露密码、token 或其他敏感信息。

### 12. 语言版本

本声明以中文版本为原始版本。中英文版本如有不一致，以中文版本为准。

## English version

### 1. Acceptance

By downloading, installing, enabling, configuring, copying, or otherwise using the Plugin, you confirm that you have read, understood, and agree to this notice and to the LICENSE file in the repository root. If you do not agree, do not download, install, or use the Plugin; if it is already installed, disable and remove it.

If you use the Plugin on behalf of an organization, employer, or other entity, you confirm that you are authorized to accept this notice on its behalf.

### 2. Purpose and key risks

The Plugin answers matching `approval/request` events in DeepSeek Harness (DSH) according to rules that you review and enable. A matching request may proceed without another confirmation from you and may run at a wider sandbox level such as `workspace-write` or `danger-full-access`. What it can do depends on the requested tool, its arguments, and other installed plugins, and may include reading or writing files outside the workspace, modifying DSH profile configuration, installing, enabling, or disabling plugins, or changing model settings.

The Plugin registers its `approval/request` listener at the front of the approval answerer chain with `prepend`; when a rule matches it returns `allowed-once` directly and does not call `next()`, so later approval listeners, extra confirmations, or custom approval logic from other plugins are skipped. Unmatched requests are passed back to the remaining chain. When the approval policy is `never`, DSH rejects before any approval listener runs.

Rules are matched only against real tool-call arguments from the session (native `tool/call` or PTC sub-call events); `reason` is used only to recognize an initial `escalate sandbox to <level>` prefix for the approval level, and otherwise is display-only and is never used for other matching or prefill; when real arguments are unavailable, the request is treated as having no arguments. Only the tool name, approval level, and these supported condition fields participate: `action`; `path` (`path`, `file_path`, `file`, `filePath`; for shell-like tools such as bash/pwsh or ops_bash, the effective working directory resolved against the session cwd); `target`; `command` (`command`, `cmd`). Other tool arguments do not participate in matching; a shell-like rule without a `path` condition matches any working directory, and no path condition is generated while a non-local execution host is selected. Path matching is case-insensitive, so on case-sensitive file systems paths that differ only by case may be treated as the same target.

You understand and agree that misconfigured rules, overly broad conditions or wildcards, misspelled tool names, overlapping rules, leaving the master switch on, DSH or other plugin updates, or approval-matching errors can cause unintended actions, data loss or disclosure, broader access, unauthorized access, or damaged configuration. Enable only rules that you fully understand and keep your own backups.

The Plugin only matches rules and auto-approves; it does not replace independent review, anti-malware protection, backups, access controls, or any other security measures. DSH still records automatic grants in its approval audit log, but the completeness, availability, and tamper resistance of that log depend on DSH and the environment and are not guaranteed.

The Plugin does not guarantee that every request is intercepted, that every risk is identified, or that it works on every DSH version or configuration.

### 3. Your responsibilities

You are responsible for reviewing rules and source code, obtaining the Plugin from a trusted source and verifying its version, testing in a non-critical environment first, keeping backups of data and configuration, importing rule files only from trusted sources, using least-privilege rules, turning off the master switch or disabling the Plugin at any time, and complying with the laws, contracts, and other rules applicable to your jurisdiction and use case.

You must not use the Plugin for unlawful activity, to infringe the rights of others, to circumvent security controls, or to access systems without authorization.

To the maximum extent permitted by applicable law, you bear the risks and consequences arising from your use of the Plugin. The Maintainer is not responsible for subsequent events or losses after you enable the whitelist, subject to Section 6 (Limitation of liability).

### 4. Data and privacy

As implemented, the Plugin itself makes no active requests to external networks. It reads approval records through DSH's local interface from at most the 12 most recent non-subagent sessions (up to 80 history items); requests from the current run are kept up to 120, and the local page displays at most 120 recent requests. It stores rules, the master-switch state, and match counts in `$DSH_HOME/permission-whitelist/library.json`.

This data remains on your device and may still be read or processed by your DSH installation, operating system, other plugins, or other people or software with access to the device. Session records may contain sensitive information; take care when others can see your screen or device.

Rule JSON that you export contains only rule definitions, not session records, approval requests, or hit counts; you are responsible for storing and sharing exported files.

When you download or install the Plugin through GitHub, dshmarket, awesome-dsh-plugin, or another third-party channel, those third parties' data practices are governed by their own privacy policies; they are not part of the Plugin.

### 5. No warranty

The Plugin is provided “AS IS” and “AS AVAILABLE.” To the maximum extent permitted by applicable law, the Maintainer gives no express or implied warranties, including warranties of merchantability, fitness for a particular purpose, non-infringement, security, error-free operation, continuous availability, or compatibility with any particular DSH version. The Maintainer has no obligation to fix bugs, vulnerabilities, or compatibility issues for you.

### 6. Limitation of liability

To the maximum extent permitted by applicable law, the Maintainer shall not be liable for any direct, indirect, incidental, special, punitive, or consequential losses arising from downloading, installing, enabling, configuring, using, or being unable to use the Plugin (including loss of data, damaged configuration, broader access, security incidents, third-party claims, lost profits, or business interruption), even if advised of the possibility of such losses.

Nothing in this notice excludes or limits liability that cannot be excluded or limited under applicable law, such as liability for intentional misconduct or gross negligence, death or personal injury, or mandatory consumer rights that you cannot waive. If any provision of this notice is held invalid or unenforceable by a competent authority, the remaining provisions remain in effect.

### 7. Third parties

DSH, DeepSeek, dshmarket, awesome-dsh-plugin, GitHub, and the third-party software, services, names, or trademarks used by the Plugin belong to their respective owners. The Plugin is not affiliated with, sponsored by, or endorsed by those parties. Your use of third-party software, services, or platforms is governed by their own terms and privacy policies.

### 8. Intellectual property and license

The intellectual property rights in the Plugin's source code and documentation belong to the Maintainer or the respective rights holders. Third-party names, trademarks, and content belong to their respective owners. Use of the Plugin is licensed under the LICENSE file in the repository root; read that file before using or distributing the Plugin. If the repository does not include a LICENSE file, then, except as expressly permitted by applicable law, no license is granted to copy, modify, distribute, or sublicense the Plugin.

If this notice conflicts with the LICENSE file regarding the license, the LICENSE file controls on that point; otherwise this notice controls.

### 9. Changes to this notice

The Maintainer may update this notice from time to time, and the updated version will be published in the Plugin's repository. Except as required by applicable law, an update takes effect when published; continued use of the Plugin means you accept the updated notice. The Maintainer will try to flag material changes in the repository or release notes but does not undertake separate individual notice.

### 10. Governing law and disputes

The interpretation and application of this notice, and disputes arising from it, are governed by the laws of the People's Republic of China (excluding conflict-of-law rules), without depriving you of mandatory protections under the law of your country or region that cannot be waived. Disputes shall be submitted to a court of competent jurisdiction.

### 11. Contact

For questions, security reports, or licensing inquiries, contact the Maintainer through the issue tracker at https://github.com/CRYUIW/dsh-permission-whitelist/issues. Do not disclose passwords, tokens, or other sensitive information in a public issue.

### 12. Language

This notice is originally drafted in Chinese. If the Chinese and English versions differ, the Chinese version prevails.
