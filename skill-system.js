// Skill 系统核心实现

class SkillSystem {
    constructor() {
        this.skills = new Map();
        this.skillCache = new Map();
    }

    /**
     * 解析 SKILL.md 文件
     * 格式:
     * ---
     * name: skill-name
     * description: Skill 描述
     * ---
     * # Skill 内容
     */
    parseSkillFile(content) {
        // 规范化换行符
        content = content.replace(/\r\n/g, '\n').trim();
        const lines = content.split('\n');
        let frontmatterEnd = -1;
        
        // 查找 frontmatter
        if (lines[0] && lines[0].trim() === '---') {
            for (let i = 1; i < lines.length; i++) {
                if (lines[i] && lines[i].trim() === '---') {
                    frontmatterEnd = i;
                    break;
                }
            }
        }

        if (frontmatterEnd === -1) {
            console.error('parseSkillFile error - lines[0]:', JSON.stringify(lines[0]));
            console.error('Full content:', content.substring(0, 200));
            throw new Error('Invalid SKILL.md format: missing frontmatter (必须以 --- 开头)');
        }

        // 解析 frontmatter
        const frontmatter = {};
        for (let i = 1; i < frontmatterEnd; i++) {
            const line = lines[i].trim();
            if (line && line !== '---') {
                const colonIndex = line.indexOf(':');
                if (colonIndex > -1) {
                    const key = line.substring(0, colonIndex).trim();
                    const value = line.substring(colonIndex + 1).trim();
                    frontmatter[key] = value;
                }
            }
        }

        if (!frontmatter.name || !frontmatter.description) {
            console.error('frontmatter:', frontmatter);
            throw new Error('Skill frontmatter must contain "name" and "description" (缺少必需字段)');
        }

        // 提取内容
        const content_body = lines.slice(frontmatterEnd + 1).join('\n').trim();

        return {
            name: frontmatter.name,
            description: frontmatter.description,
            content: content_body,
            metadata: frontmatter
        };
    }

    /**
     * 注册 Skill
     */
    registerSkill(skillData) {
        if (this.skills.has(skillData.name)) {
            console.warn(`Skill "${skillData.name}" already exists, overwriting...`);
        }
        this.skills.set(skillData.name, skillData);
        this.skillCache.delete(skillData.name); // 清除缓存
    }

    /**
     * 获取 Skill 列表（用于展示给 Agent）
     */
    listSkills() {
        return Array.from(this.skills.values()).map(skill => ({
            name: skill.name,
            description: skill.description
        }));
    }

    /**
     * 加载特定 Skill
     */
    async loadSkill(name) {
        if (this.skillCache.has(name)) {
            return this.skillCache.get(name);
        }

        const skill = this.skills.get(name);
        if (!skill) {
            throw new Error(`Skill "${name}" not found. Available: ${Array.from(this.skills.keys()).join(', ')}`);
        }

        const result = {
            title: `Loaded skill: ${name}`,
            output: [
                `## Skill: ${skill.name}`,
                '',
                `**Description**: ${skill.description}`,
                '',
                skill.content
            ].join('\n'),
            metadata: {
                name: skill.name
            }
        };

        this.skillCache.set(name, result);
        return result;
    }

    /**
     * 删除 Skill
     */
    removeSkill(name) {
        if (this.skills.delete(name)) {
            this.skillCache.delete(name);
            return true;
        }
        return false;
    }

    /**
     * 清空所有 Skills
     */
    clearSkills() {
        this.skills.clear();
        this.skillCache.clear();
    }
}

// 全局 Skill 系统实例
const skillSystem = new SkillSystem();

// 工具定义：用于 Agent 调用

/**
 * Skill Tool - 允许 Agent 加载和使用 Skills
 */
const SkillTool = {
    id: 'skill',
    name: 'Skill Tool',
    description: () => {
        const skills = skillSystem.listSkills();
        if (skills.length === 0) {
            return 'Load a skill to get detailed instructions. No skills available. Upload SKILL.md files first.';
        }
        return [
            'Load a skill to get detailed instructions for a specific task.',
            'Skills provide specialized knowledge and step-by-step guidance.',
            'Available skills:',
            ...skills.map(s => `  - ${s.name}: ${s.description}`),
        ].join('\n');
    },
    parameters: {
        type: 'object',
        properties: {
            name: {
                type: 'string',
                description: 'The skill identifier to load (e.g., "code-review")'
            }
        },
        required: ['name']
    },
    async execute(params) {
        try {
            const result = await skillSystem.loadSkill(params.name);
            return {
                success: true,
                ...result
            };
        } catch (error) {
            return {
                success: false,
                title: 'Error',
                output: `❌ Error loading skill: ${error.message}`
            };
        }
    }
};

/**
 * File Tool - 允许 Agent 读取用户上传的文件
 */
const FileTool = {
    id: 'file',
    name: 'File Tool',
    description: 'Read contents of uploaded files',
    parameters: {
        type: 'object',
        properties: {
            filename: {
                type: 'string',
                description: 'The filename to read'
            }
        },
        required: ['filename']
    },
    async execute(params) {
        try {
            const files = document.getElementById('uploadedFiles').files;
            let found = false;
            let content = '';

            for (const file of files) {
                if (file.name === params.filename) {
                    content = await file.text();
                    found = true;
                    break;
                }
            }

            if (!found) {
                throw new Error(`File not found: ${params.filename}`);
            }

            return {
                success: true,
                title: `Read file: ${params.filename}`,
                output: content
            };
        } catch (error) {
            return {
                success: false,
                title: 'Error',
                output: `❌ Error reading file: ${error.message}`
            };
        }
    }
};

/**
 * 处理 Agent 调用工具
 */
async function executeTool(toolName, params) {
    let tool = null;

    if (toolName === 'skill') {
        tool = SkillTool;
    } else if (toolName === 'file') {
        tool = FileTool;
    } else {
        return {
            success: false,
            output: `❌ Unknown tool: ${toolName}`
        };
    }

    try {
        return await tool.execute(params);
    } catch (error) {
        return {
            success: false,
            output: `❌ Tool execution error: ${error.message}`
        };
    }
}

/**
 * 获取可用工具的 JSON Schema 格式
 */
function getAvailableTools() {
    return [
        {
            name: 'skill',
            description: SkillTool.description(),
            input_schema: {
                type: 'object',
                properties: SkillTool.parameters.properties,
                required: SkillTool.parameters.required
            }
        },
        {
            name: 'file',
            description: FileTool.description,
            input_schema: {
                type: 'object',
                properties: FileTool.parameters.properties,
                required: FileTool.parameters.required
            }
        }
    ];
}
