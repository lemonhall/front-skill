// 使用原生 Fetch API 直接调用 DeepSeek Anthropic 兼容 API
// 集成 Skill 系统和工具调用

// 对话历史
const conversationHistory = [];

async function sendMessage() {
    const apiKey = document.getElementById('apiKey').value.trim();
    const message = document.getElementById('message').value.trim();
    const output = document.getElementById('output');
    const status = document.getElementById('status');
    const sendBtn = document.getElementById('sendBtn');

    // 验证输入
    if (!apiKey) {
        output.textContent = '❌ 错误：请输入 DeepSeek API Key';
        output.classList.add('error');
        status.textContent = '';
        return;
    }

    if (!message) {
        output.textContent = '❌ 错误：请输入消息内容';
        output.classList.add('error');
        status.textContent = '';
        return;
    }

    // 清空之前的输出
    output.textContent = '正在请求 DeepSeek API...';
    output.classList.remove('error', 'success');
    output.classList.add('loading');
    status.textContent = '⏳ 加载中...';
    status.classList.remove('error', 'success');
    status.classList.add('loading');
    sendBtn.disabled = true;

    try {
        // 添加用户消息到历史
        conversationHistory.push({
            role: 'user',
            content: message
        });

        // 调用 LLM - 支持工具调用
        await callLLMWithTools(apiKey, output, status);

    } catch (error) {
        // 处理错误
        let errorMessage = error.message;
        
        if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
            errorMessage = '❌ 网络错误: 无法连接到 DeepSeek API。\n请检查：\n1. 网络连接是否正常\n2. 是否需要代理\n3. 防火墙设置';
        } else if (!errorMessage.startsWith('❌')) {
            errorMessage = '❌ 错误: ' + errorMessage;
        }

        output.textContent = errorMessage;
        output.classList.remove('loading', 'success');
        output.classList.add('error');
        status.textContent = '❌ 请求失败';
        status.classList.remove('loading', 'success');
        status.classList.add('error');

        console.error('API Error:', error);
    } finally {
        sendBtn.disabled = false;
    }
}

/**
 * 调用 LLM - 支持工具循环
 */
async function callLLMWithTools(apiKey, output, status, depth = 0) {
    const maxDepth = 5; // 防止无限循环
    if (depth >= maxDepth) {
        throw new Error('Maximum tool call depth reached');
    }

    try {
        // 构建系统提示
        const systemPrompt = [
            '你是一个有用的 AI 助手。',
            '你可以使用以下工具来帮助用户：',
            '',
            getAvailableTools().map(tool => 
                `- ${tool.name}: ${tool.description}`
            ).join('\n'),
            '',
            '当需要使用工具时，返回格式为:',
            '<tool_use>',
            '<name>工具名</name>',
            '<input>{JSON 参数}</input>',
            '</tool_use>',
            '',
            '然后继续提供响应。'
        ].join('\n');

        const requestBody = {
            model: 'deepseek-chat',
            max_tokens: 2048,
            messages: [
                { role: 'user', content: systemPrompt },
                ...conversationHistory
            ]
        };

        const response = await fetch('https://api.deepseek.com/anthropic/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            let errorMessage = '❌ API 错误';
            
            if (response.status === 401) {
                errorMessage = '❌ 认证失败: 请检查 API Key 是否正确';
            } else if (response.status === 429) {
                errorMessage = '❌ 限流错误: 请求过于频繁，请稍后重试';
            } else if (response.status === 500) {
                errorMessage = '❌ 服务器错误: DeepSeek API 暂时不可用';
            } else {
                errorMessage = `❌ 请求失败 (${response.status}): ${errorData.error?.message || '未知错误'}`;
            }
            
            throw new Error(errorMessage);
        }

        const data = await response.json();
        let responseText = data.content
            .map((block) => {
                if (block.type === 'text') {
                    return block.text;
                }
                return '';
            })
            .join('');

        // 检查是否包含工具调用
        const toolUsePattern = /<tool_use>\s*<name>(\w+)<\/name>\s*<input>([\s\S]*?)<\/input>\s*<\/tool_use>/g;
        const toolMatches = [...responseText.matchAll(toolUsePattern)];

        if (toolMatches.length > 0) {
            // 有工具调用
            let toolResults = [];

            for (const match of toolMatches) {
                const toolName = match[1];
                let params;
                try {
                    params = JSON.parse(match[2]);
                } catch (e) {
                    params = { error: 'Failed to parse tool parameters' };
                }

                // 执行工具
                const toolResult = await executeTool(toolName, params);
                
                // 显示工具执行结果
                output.textContent += `\n\n🔧 执行工具: ${toolName}\n参数: ${JSON.stringify(params)}\n结果:\n${toolResult.output}`;

                // 添加工具结果到历史
                conversationHistory.push({
                    role: 'assistant',
                    content: responseText
                });

                conversationHistory.push({
                    role: 'user',
                    content: `工具 ${toolName} 的执行结果:\n${toolResult.output}`
                });

                toolResults.push({
                    toolName,
                    result: toolResult
                });
            }

            // 继续调用 LLM 处理工具结果
            await callLLMWithTools(apiKey, output, status, depth + 1);

        } else {
            // 没有工具调用，直接返回响应
            conversationHistory.push({
                role: 'assistant',
                content: responseText
            });

            // 显示最终响应
            output.textContent = responseText;
            output.classList.remove('loading', 'error');
            output.classList.add('success');
            
            // 显示统计信息
            const tokenInfo = data.usage 
                ? `输入令牌: ${data.usage.input_tokens}, 输出令牌: ${data.usage.output_tokens}`
                : '令牌统计: 无';
            status.textContent = `✅ 成功 | ${tokenInfo}`;
            status.classList.remove('loading', 'error');
            status.classList.add('success');
        }

    } catch (error) {
        throw error;
    }
}

function clearOutput() {
    document.getElementById('output').textContent = '等待输入...';
    document.getElementById('output').className = 'output-box';
    document.getElementById('status').textContent = '';
    document.getElementById('status').className = 'status';
    conversationHistory.length = 0;
}

/**
 * 处理 SKILL.md 文件上传
 */
async function handleSkillUpload(event) {
    const files = event.target.files;
    const skillsList = document.getElementById('skillsList');
    skillsList.innerHTML = '';

    if (files.length === 0) {
        const item = document.createElement('div');
        item.className = 'skill-item';
        item.innerHTML = '<span style="color: #888;">暂无 Skill 文件</span>';
        skillsList.appendChild(item);
        return;
    }

    for (const file of files) {
        // 接受 SKILL.md 和 *.skill.md 格式
        if (file.name.toUpperCase() === 'SKILL.MD' || file.name.toLowerCase().endsWith('.skill.md')) {
            try {
                const content = await file.text();
                console.log(`📝 正在解析 ${file.name}...`);
                console.log(`文件大小: ${content.length} 字节`);
                console.log(`文件开头:`, content.substring(0, 100));
                
                const skillData = skillSystem.parseSkillFile(content);
                skillSystem.registerSkill(skillData);

                console.log(`✅ 已加载 Skill: ${skillData.name}`);

                const item = document.createElement('div');
                item.className = 'skill-item';
                item.innerHTML = `
                    <div style="flex: 1;">
                        <span class="skill-name">✓ ${skillData.name}</span>
                        <span class="skill-desc">${skillData.description}</span>
                    </div>
                    <button onclick="skillSystem.removeSkill('${skillData.name}'); location.reload();" class="skill-remove" title="删除此 Skill">×</button>
                `;
                skillsList.appendChild(item);
            } catch (error) {
                console.error(`❌ 加载 ${file.name} 失败:`, error);
                
                const item = document.createElement('div');
                item.className = 'skill-item error';
                item.style.flexDirection = 'column';
                item.style.alignItems = 'flex-start';
                item.innerHTML = `
                    <div style="font-weight: 600;">❌ ${file.name}</div>
                    <div style="font-size: 11px; margin-top: 4px; color: inherit;">
                        ${error.message}
                    </div>
                    <div style="font-size: 11px; margin-top: 4px; opacity: 0.8;">
                        💡 提示: 文件必须以 --- 开头，包含 name 和 description 字段
                    </div>
                `;
                skillsList.appendChild(item);
            }
        }
    }

    // 显示已加载的 Skills 摘要
    const loadedSkills = skillSystem.listSkills();
    if (loadedSkills.length > 0) {
        console.log(`📚 已加载 ${loadedSkills.length} 个 Skills:`, loadedSkills.map(s => s.name).join(', '));
    }
}

// 支持回车键发送（Ctrl+Enter）
document.getElementById('message').addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.key === 'Enter') {
        sendMessage();
    }
});

console.log('✅ 页面加载成功，已准备就绪');
console.log('📦 Skill 系统已初始化');
