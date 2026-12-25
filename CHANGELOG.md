# Changelog

## 0.1.0 — 2026-12-26

### 中文

首个公开版本。

- 提供左栏「权限白名单」面板：规则管理、最近审批请求（历史 12 个会话 / 80 条，本次运行最多 120 条）、匹配预览、请求预填、规则导入导出。
- 支持按工具、审批级别及 `action` / `path` / `target` / `command` 条件匹配审批请求；条件更具体的规则优先。
- 命中已启用规则时返回 `allowed-once`，由 DSH 继续写入审批审计记录；未命中时继续交给后续审批链路。
- 规则保存在 `$DSH_HOME/permission-whitelist/library.json`；导入的规则一律先停用，要求用户审核后再启用。
- 修复验证：`npm test`（core / host / client static 三组测试）。

### English

First public release.

- Adds the **Permission whitelist** sidebar panel with rule management, recent approval requests (history from 12 sessions / 80 items, up to 120 live items), match previews, request-based prefill, and rule import/export.
- Matches approval requests by tool, optional approval level, and `action` / `path` / `target` / `command` conditions; more specific rules win.
- Returns `allowed-once` for matching enabled rules while DSH still records the approval audit events; unmatched requests continue through the remaining approval chain.
- Stores rules in `$DSH_HOME/permission-whitelist/library.json`; imported rules are always disabled until the user reviews and enables them.
- Verified by `npm test` (core / host / client static test suites).
