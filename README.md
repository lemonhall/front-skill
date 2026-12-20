# 本地 AI 助手 + Skills 系统

一个基于 HTML5 的本地 AI 助手，集成了 DeepSeek API 和 Skills 管理系统。

## 功能特性

✨ **核心功能**
- 🤖 基于 DeepSeek API 的 AI 对话
- 📚 可扩展的 Skills 系统
- 📁 上传和管理本地文件
- 🔧 工具调用（Tool Calling）能力
- 💬 对话历史管理
- 🎯 自动工具选择和执行

## 快速开始

### 1. 打开应用

在浏览器中打开 `deepseek-demo.html`：
- 直接打开文件（推荐用于开发）
- 或通过 HTTP 服务器：`python -m http.server 8000`

### 2. 配置 API Key

获取 DeepSeek API Key：
1. 访问 https://platform.deepseek.com
2. 申请 API Key
3. 将其粘贴到应用中

### 3. 使用 Skills

#### 方式 A：使用预置的 Skills

应用预带了两个示例 Skill：
- **code-review** - 代码审查建议
- **api-design** - API 设计指南

在聊天中输入：
```
请根据 code-review Skill 的标准审查这段代码：
```

#### 方式 B：上传自定义 Skill

1. 切换到 **Skills 管理** 标签页
2. 点击上传区域或拖拽 SKILL.md 文件
3. Skill 会自动加载并可供 AI 使用

### 4. 上传文件供 AI 分析

1. 在 **Skills 管理** 标签页中
2. 上传任何格式的文件（代码、文本、配置等）
3. 在聊天中请求 AI 分析这些文件

## Skill 文件格式

SKILL.md 文件使用 YAML frontmatter + Markdown 内容：

```markdown
---
name: my-skill
description: 这个 Skill 的简短描述
---

# Skill 标题

## 介绍
详细说明此 Skill 的用途

## 步骤
1. 步骤一
2. 步骤二
3. 步骤三

## 最佳实践
- 实践一
- 实践二
```

**必需字段：**
- `name` - Skill 的唯一标识符（使用小写字母和连字符）
- `description` - 简短的描述（一句话）

**可选字段：**
- 任何其他 YAML 字段都会被保留在元数据中

## 工作流程

```
用户输入
  ↓
AI 分析并选择合适的 Skill
  ↓
[可选] 调用工具读取 Skill 内容
  ↓
[可选] 调用文件工具读取用户上传的文件
  ↓
AI 基于 Skill 和文件内容生成响应
  ↓
显示响应并保存到对话历史
  ↓
[如需] 继续迭代
```

## 可用工具

### 1. Skill Tool
**功能**: 加载和使用 Skills

**调用格式**:
```
<tool_use>
<name>skill</name>
<input>{"name": "code-review"}</input>
</tool_use>
```

### 2. File Tool
**功能**: 读取用户上传的文件

**调用格式**:
```
<tool_use>
<name>file</name>
<input>{"filename": "example.js"}</input>
</tool_use>
```

## 示例对话

### 示例 1: 代码审查

**用户输入**:
```
请帮我审查这段 JavaScript 代码：
function getUserData(id) {
  var x = database.query("SELECT * FROM users WHERE id=" + id)
  return x
}
```

**AI 流程**:
1. 自动识别需要代码审查
2. 调用 `skill` 工具加载 "code-review" Skill
3. 基于 Skill 的标准分析代码
4. 返回详细的审查意见

### 示例 2: 文件分析

**用户输入**:
```
分析我上传的 API 设计文档，根据 api-design Skill 的标准给出建议
```

**AI 流程**:
1. 调用 `file` 工具读取上传的文件
2. 调用 `skill` 工具加载 "api-design" Skill
3. 结合 Skill 内容分析文件
4. 返回改进建议

## 架构设计

### 文件结构
```
html/
├── deepseek-demo.html      # 主 HTML 文件（DOM 结构）
├── deepseek-demo.css       # 样式文件
├── deepseek-demo.js        # 主逻辑（API 调用、对话流程）
├── skill-system.js         # Skill 系统实现
├── SKILL.code-review.md    # 示例 Skill：代码审查
└── SKILL.api-design.md     # 示例 Skill：API 设计
```

### 关键类和函数

**SkillSystem 类**
- `parseSkillFile(content)` - 解析 SKILL.md 文件
- `registerSkill(skillData)` - 注册 Skill
- `listSkills()` - 获取 Skill 列表
- `loadSkill(name)` - 加载特定 Skill

**主要函数**
- `sendMessage()` - 发送用户消息
- `callLLMWithTools()` - 调用 LLM（支持工具循环）
- `executeTool()` - 执行工具
- `handleSkillUpload()` - 处理 Skill 文件上传
- `switchTab()` - 切换标签页

## 安全注意

⚠️ **开发环境注意**
- API Key 会暴露在浏览器中
- 仅用于本地开发或演示
- 生产环境应通过后端中转 API 请求

## 创建自定义 Skill

### 步骤 1: 创建 SKILL.md 文件

```markdown
---
name: testing-best-practices
description: 软件测试的最佳实践指南
---

# 测试最佳实践

## 测试类型

### 单元测试
- 测试单个函数/方法
- 应覆盖正常和异常情况

### 集成测试
- 测试多个模块的交互
- 验证数据流正确性

## 最佳实践
...
```

### 步骤 2: 上传到应用
1. 打开应用的 **Skills 管理** 标签
2. 上传你的 SKILL.md 文件
3. Skill 自动可用

### 步骤 3: 在聊天中使用
```
请基于 testing-best-practices Skill 设计我的测试方案
```

## 故障排除

### 问题 1: 上传 Skill 后没有显示

**解决方案**:
- 确保文件名为 `SKILL.md` 或 `*.skill.md`
- 检查 frontmatter 格式是否正确（必须以 `---` 开头）
- 检查浏览器控制台（F12）查看错误信息

### 问题 2: AI 不调用 Skill

**解决方案**:
- 确保在消息中提及 Skill 名称
- 尝试明确说："根据 xxx Skill..."
- 检查 Skill 是否正确加载（Skills 管理标签中应该显示）

### 问题 3: API 调用失败

**解决方案**:
- 验证 API Key 正确
- 检查网络连接
- 确保 DeepSeek API 服务可用
- 检查浏览器控制台的错误信息

## 扩展功能

想要添加更多功能？以下是可能的方向：

### 功能1: 数据库集成
- 使用 IndexedDB 保存对话历史
- 保存用户的 Skill 配置

### 功能2: Web Worker 支持
- 离线 Skill 处理
- 异步任务管理

### 功能3: 流式响应
- 实现 SSE 流式更新
- 实时显示 AI 响应

### 功能4: 多 LLM 支持
- 支持 OpenAI、Anthropic 等
- 动态模型选择

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！

## 相关资源

- [Skill 系统设计](../../SKILLS_AND_TOOLS_GUIDE.md)
- [OpenCode 项目](https://github.com/anomalyco/opencode)
- [DeepSeek API 文档](https://platform.deepseek.com)

---

> **License notice (2026-12-20):** this repository is licensed under the **MIT + NO CLAUDE License (MITNC-1.0)** — see [LICENSE](LICENSE). It supersedes earlier license statements in this README. Third-party components keep their original licenses. Upstream license: https://github.com/the-shop/mitnc
