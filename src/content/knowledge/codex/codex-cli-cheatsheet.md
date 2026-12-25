---
title: Codex CLI 日常命令速查
description: 在 macOS + zsh 上使用 Codex CLI 的常用命令、斜杠命令、审批与沙箱、Git 审查、一次性执行和故障排查速查。
date: 2026-12-25
topics:
  - codex
tags:
  - codex
  - cli
  - ai
  - magento
status: reference
---

适用于 macOS + zsh，按本机 `codex-cli 0.180.0` 核对。建议先进入项目根目录，尤其是恢复会话、审查代码和运行脚本时。

## 1. 高频命令

在终端中输入以下命令。带引号的任务描述可以直接换成自己的需求。

| 想做什么 | 终端命令 |
| --- | --- |
| 在当前目录开始对话 | `codex` |
| 带着问题启动 | `codex "梳理这个项目的入口和测试命令"` |
| 只读分析，禁止请求提权 | `codex -s read-only -a never "分析最近一次提交的影响"` |
| 接着上次的任务做 | `codex resume --last` |
| 从历史会话里选择 | `codex resume` |
| 复制上次会话，探索另一种方案 | `codex fork --last` |
| 审查所有未提交改动 | `codex review --uncommitted` |
| 审查最新提交 | `codex review --commit HEAD` |
| 执行一次任务后退出 | `codex exec -s read-only "总结当前分支最近三次提交"` |
| 启用实时网页搜索 | `codex --search "查阅官方文档，列出升级注意事项并附来源"` |
| 查看登录状态 | `codex login status` |
| 快速诊断本机环境 | `codex doctor --summary` |

## 2. 进入 Codex 后用哪些命令

在 **Codex 输入框**输入 `/` 查看当前可用菜单。部分命令随版本、账号和功能开关变化。

| 命令 | 用途 |
| --- | --- |
| `/status` | 查看会话 ID、上下文用量和额度等信息 |
| `/model` | 选择当前会话的模型 |
| `/permissions` | 查看或调整当前会话的权限 |
| `/plan` | 切换计划模式，先讨论方案 |
| `/diff` | 查看工作区的 Git 差异 |
| `/review` | 发起代码审查，选择未提交改动或基准分支 |
| `/compact` | 压缩长对话的上下文，保留摘要继续工作 |
| `/rename` | 给会话起名，方便按工单查找 |
| `/resume`、`/fork` | 恢复历史会话或从当前对话分出新会话 |
| `/mcp` | 查看外部工具服务器的连接状态 |
| `/init` | 为项目生成 AGENTS.md 初稿，已有规则时先检查原文件 |
| `/new`、`/exit` | 开始新会话或退出 CLI |

## 3. 指定项目、截图和会话

以下示例中的路径、会话 ID 和分支名需按实际情况替换。

```bash
# 从任意目录启动指定项目
codex -C "$HOME/Projects/magento"

# 附上截图。把提示词放在 -i 前面，避免被当成另一个图片路径
codex "对照截图定位结账页布局异常，先说明原因" -i ./checkout.png

# 直接在终端滚动查看之前的输出
codex --no-alt-screen

# 找不到之前的会话时，取消当前目录过滤
codex resume --all

# 精确恢复某次会话并追加任务
codex resume "会话ID" "继续验证上次的修改，列出未覆盖的场景"

# 打开会话管理界面
codex agents
```

**分出会话时注意文件隔离。** `codex fork --last` 会复制对话历史，两个会话仍可能修改同一批文件。需要独立工作目录时，可在 Git 仓库中用 `codex fork --last --worktree` 创建新的工作树。开始前先核对新工作树的分支和文件状态。

## 4. 审批与沙箱

本机核对时，用户配置文件 `~/.codex/config.toml` 中有以下设置。这里只展示现有值，无需重复追加。

```toml
approval_policy = "on-request"
approvals_reviewer = "auto_review"
sandbox_mode = "workspace-write"
```

| 设置 | 决定什么 | 本机行为 |
| --- | --- | --- |
| `approval_policy` | 何时请求审批 | Codex 按需发起请求 |
| `approvals_reviewer` | 谁处理请求 | 自动审核器评估请求，可能拒绝 |
| `sandbox_mode` | 命令默认能写到哪里 | 允许写入工作区等授权目录 |

```bash
# 只检查审批和沙箱相关配置，避免打印整个配置文件
grep -nE '^(approval_policy|approvals_reviewer|sandbox_mode)[[:space:]]*=' ~/.codex/config.toml

# 查看自动审核功能开关
codex features list | grep guardian_approval

# 仅分析，不请求突破只读沙箱
codex -s read-only -a never

# 初始对话使用工作区写入权限和自动审核
codex --approve-for-me

# 允许写入工作区，遇到需要额外授权的命令时直接返回失败
codex -s workspace-write -a never
```

**`-a never` 会关闭审批请求，沙箱限制仍然有效。** `-a on-request` 只决定何时发起请求，单独指定它不会把自动审核切换为人工审核。配置文件反映默认值，项目配置、启动参数和受管策略也可能影响实际权限。

## 5. Git 审查与 Magento 排查

先用 `git status --short --branch` 确认仓库和分支，再根据审查范围选一条。

```bash
# 包含已暂存、未暂存和未跟踪的文件
codex review --uncommitted

# 与本地已有的远程跟踪分支比较，请换成工单实际目标分支
codex review --base origin/develop

# 只看某次提交，把 HEAD 换成提交哈希即可
codex review --commit HEAD
```

`--base` 使用本地可解析的 Git 引用。需要对照最新远程状态时，先确认远程名称并按项目约定同步。上述三种范围分别使用。

### 可直接复用的排查提示词

```bash
# Magento 依赖注入
codex -s read-only -a never "追踪结账页相关的 di.xml、preference 和 plugin，列出调用顺序及文件路径"

# 排查定时任务
codex -s read-only -a never "从 crontab.xml 追踪订单邮件任务，检查重复发送条件，给出验证步骤"

# 提交前检查
codex -s read-only -a never "检查未提交的 PHP 改动，按风险排序，标出文件、行号和建议运行的测试"
```

## 6. 一次性执行与保存结果

`codex exec` 适合脚本和无需来回讨论的任务。默认会检查 Git 仓库，建议在仓库内运行。管道输入也会发送给模型，先移除密钥、客户资料和敏感日志。

```bash
# 只根据已暂存的差异起草提交信息，不执行提交
git diff --cached | codex exec -s read-only "根据输入生成一条简短的中文提交信息"

# 仅保存最终回答。使用新的临时文件，避免覆盖已有报告
report=$(mktemp) && codex exec -s read-only -o "$report" "总结最近一次提交的风险" && printf '报告保存在 %s\n' "$report"

# 向标准输出写入 JSONL 事件流，每行一个 JSON 对象
codex exec --json -s read-only "列出项目的测试入口"

# 继续最近一次会话。存在多个任务时，建议把 --last 换成会话 ID
codex exec resume --last "根据上次的分析列出回归测试清单，不修改文件"
```

需要独立的一次性回答时，在 `codex exec` 后加 `--ephemeral`，该次会话不会保存到本地会话历史，之后无法通过 `resume` 找回。

## 7. 登录、工具与故障排查

| 场景 | 命令 |
| --- | --- |
| 登录或检查登录状态 | `codex login`、`codex login status` |
| 使用设备码登录 | `codex login --device-auth` |
| 清除本机已保存的登录凭据 | `codex logout` |
| 查看 MCP 服务器列表 | `codex mcp list` |
| 为支持 OAuth 的服务器登录 | `codex mcp login "服务器名"` |
| 查看功能开关 | `codex features list` |
| 只诊断网络 | `codex doctor --network-only` |
| 检查是否装了多个 Codex | `type -a codex` |
| 查看当前版本 | `codex --version` |
| 更新本机 Homebrew 安装的 Codex | `brew upgrade --cask codex` |
| 为当前 zsh 会话加载命令补全 | `source <(codex completion zsh)` |

**参数报错时先看对应子命令的帮助。** 交互模式、一次性执行和代码审查支持的参数不同。升级后可用下面的命令重新核对。

```bash
codex --help
codex resume --help
codex exec --help
codex review --help
codex mcp --help
```

官方参考见 [Codex CLI 命令与参数](https://developers.openai.com/codex/cli/reference/) 和 [交互式斜杠命令](https://developers.openai.com/codex/cli/slash-commands/)。
