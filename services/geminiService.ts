import { GoogleGenAI, Type } from "@google/genai";
import type { GameState, AiRules, TurnOutput, GeneratedSetup } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- JSON Schemas ---
const memorySchema = {
    type: Type.OBJECT,
    properties: {
        index: { type: Type.STRING, description: '记忆的简短索引或标题' },
        content: { type: Type.STRING, description: '对记忆事件的详细描述' },
        importance: { type: Type.NUMBER, description: '记忆的重要性，范围1-10' },
    },
    required: ['index', 'content', 'importance'],
};

const shortTermMemorySchema = {
    type: Type.OBJECT,
    properties: {
        timestamp: { type: Type.STRING, description: '事件发生时的游戏内时间' },
        content: { type: Type.STRING, description: '对近期发生的事件的简短描述' },
    },
    required: ['timestamp', 'content'],
};

const characterSchema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.STRING, description: '角色的唯一标识符，例如 "character_1"' },
        name: { type: Type.STRING, description: '角色的名字' },
        profile: { type: Type.STRING, description: '角色的详细人设，包括性格、背景、目标等' },
        longTermMemories: { type: Type.ARRAY, items: memorySchema, description: '角色的长期核心记忆列表' },
        shortTermMemories: { type: Type.ARRAY, items: shortTermMemorySchema, description: '角色对近期事件的短期记忆列表' },
        behaviorModel: { type: Type.STRING, description: '角色的核心行为模式和反应逻辑' },
        location: { type: Type.STRING, description: '角色当前所在的具体位置' },
        appearance: { type: Type.STRING, description: '角色的外貌描述' },
        actions: { type: Type.STRING, description: '角色当前的动作或姿态' },
        interactions: { type: Type.STRING, description: '与该角色相关的可交互内容' },
    },
    required: ['id', 'name', 'profile', 'longTermMemories', 'shortTermMemories', 'behaviorModel', 'location', 'appearance', 'actions', 'interactions'],
};

const plotPointSchema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.STRING, description: '伏笔的唯一标识符' },
        description: { type: Type.STRING, description: '伏笔或关键剧情点的描述' },
        triggered: { type: Type.BOOLEAN, description: '该伏笔是否已被触发' },
    },
    required: ['id', 'description', 'triggered'],
};

const gameStateSchema = {
    type: Type.OBJECT,
    properties: {
        worldview: { type: Type.STRING, description: '宏大的世界观设定' },
        plotMemory: { type: Type.ARRAY, items: plotPointSchema },
        characters: { type: Type.ARRAY, items: characterSchema },
        playerCharacterId: { type: Type.STRING, description: '玩家所扮演角色的ID' },
        currentTime: { type: Type.STRING, description: '游戏内的当前时间' },
        currentLocation: { type: Type.STRING, description: '玩家当前所处的宏观地点' },
        environmentDescription: { type: Type.STRING, description: '对当前环境的详细描述' },
        currentEvent: { type: Type.STRING, description: '对刚刚发生的事件的简短、客观的总结' },
        otherInfo: { type: Type.STRING, description: '任何其他相关的背景信息' },
    },
    required: ['worldview', 'plotMemory', 'characters', 'playerCharacterId', 'currentTime', 'currentLocation', 'environmentDescription', 'currentEvent'],
};

const characterTurnInfoSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: '角色的名字' },
        status: { type: Type.STRING, description: '对该角色当前状态的客观描述，包括位置、姿势、衣着、表情等' },
        action: { type: Type.STRING, description: '该角色在本回合的具体行动，包括发言内容和外在表现' },
    },
    required: ['name', 'status', 'action'],
};

const turnOutputSchema = {
    type: Type.OBJECT,
    properties: {
        playerAction: { type: Type.STRING, description: '玩家本回合输入的原始指令' },
        timestamp: { type: Type.STRING, description: '事件发生时的具体游戏时间 (格式: YYYY年MM月DD日 HH:mm:ss)' },
        location: { type: Type.STRING, description: '事件发生的具体地点' },
        environment: { type: Type.STRING, description: '对周围环境的客观描述' },
        characters: {
            type: Type.ARRAY,
            items: characterTurnInfoSchema,
            description: '场景中所有角色的状态和行动列表'
        },
    },
    required: ['playerAction', 'timestamp', 'location', 'environment', 'characters'],
};

// --- NEW SCHEMA for Random Generation ---
const generatedSetupSchema = {
    type: Type.OBJECT,
    properties: {
        style: { type: Type.STRING, description: '生成的游戏风格，例如：黑暗奇幻、赛博朋克' },
        worldview: { type: Type.STRING, description: '生成的宏大世界观设定' },
        characters: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    profile: { type: Type.STRING, description: '一个角色的详细人设，包括性格、背景、目标等' }
                },
                required: ['profile']
            },
            description: '生成的角色设定列表，第一个应为玩家角色'
        },
        opening: { type: Type.STRING, description: '生成的开局场景描述' },
    },
    required: ['style', 'worldview', 'characters', 'opening'],
};

// --- Game Initialization ---
export async function initializeGame(
    style: string,
    worldview: string,
    characters: { profile: string }[],
    opening: string
): Promise<GameState> {
    const prompt = `
      请根据以下设定，为我创建一个文字角色扮演游戏的初始世界状态。请严格按照提供的JSON Schema格式返回数据。

      1.  **游戏风格**: ${style}
      2.  **初始世界观**: ${worldview}
      3.  **角色设定**:
          ${characters.map((c, i) => `- 角色 ${i + 1}: ${c.profile}`).join('\n')}
          请将第一个角色设定为玩家角色（playerCharacter）。
      4.  **开局场景**: ${opening}

      请基于以上信息，生成一个完整的 GameState JSON 对象。确保所有字段都已填充，特别是 currentTime, currentLocation, 和 environmentDescription，它们需要与开局场景紧密相关。为每个角色生成一个独特的ID，并从角色1开始，将其ID设为 playerCharacterId。
      - 'longTermMemories' 和 'shortTermMemories' 初始应为空数组。
      - 'currentEvent' 字段应为 "故事的开端"。
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: gameStateSchema,
            },
        });

        const jsonText = response.text?.trim();
        if (!jsonText) {
            console.error("Gemini initialization response was empty. Response:", response);
            throw new Error("AI未能生成有效的初始游戏世界。可能是由于内容安全策略或API错误。");
        }
        return JSON.parse(jsonText) as GameState;
    } catch (error) {
        console.error("Error initializing game with Gemini:", error);
        throw new Error("无法初始化游戏世界，请检查API密钥或稍后再试。");
    }
}

// --- NEW AI ASSISTANT: Random Generator ---
export async function generateRandomSetup(
    atmosphere: string,
    theme: string,
    additions: string,
    rule: string
): Promise<GeneratedSetup> {
    const prompt = `
        ${rule}

        # 用户输入:
        - **氛围**: ${atmosphere || '无'}
        - **主题**: ${theme || '无'}
        - **其它补充**: ${additions || '无'}

        # 任务:
        请基于以上用户输入，生成一个完整的开局设定。请严格按照JSON Schema格式返回。
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: generatedSetupSchema,
            },
        });
        const jsonText = response.text?.trim();
        if (!jsonText) {
            console.error("Gemini random setup response was empty. Response:", response);
            throw new Error("AI未能生成有效的随机设定。可能是由于内容安全策略或API错误。");
        }
        return JSON.parse(jsonText) as GeneratedSetup;
    } catch (error) {
        console.error("Error generating random setup with Gemini:", error);
        throw new Error("AI在生成随机世界时遇到了问题，请检查API密钥或稍后再试。");
    }
}


// --- REFACTORED AI ASSISTANTS ---

// 底层AI助手 1: 自由剧本设计师 (核心)
async function freeScriptDesigner(
    currentGameState: GameState, 
    playerInput: string,
    rule: string
): Promise<GameState> {
    const prompt = `
      ${rule}

      # 当前世界状态 (Current GameState):
      ${JSON.stringify(currentGameState, null, 2)}

      # 玩家的最新行动 (Player's Latest Action):
      "${playerInput}"

      # 你的任务:
      基于当前世界状态和玩家的行动，设计接下来发生的剧情。你拥有极高的自由度。
      - 如果玩家行为无明确剧情走向，或是在探索未知，你需要主动创造新的剧情、事件、甚至角色来推动故事。
      - 你可以设计只有NPC参与的、玩家视角之外的事件，并更新他们的状态。
      - 你的最终输出必须是一个完整的、更新后的 GameState JSON 对象。
      
      # 重要规则:
      1.  **推进时间**: 必须合理地推进 'currentTime'。
      2.  **更新事件**: 必须生成一个简短、客观的事件总结，并更新到 'currentEvent' 字段中。
      3.  **管理记忆**: 对于参与了事件的角色，必须在其 'shortTermMemories' 数组中添加新的短期记忆。对于重大事件，则在 'longTermMemories' 中添加记忆。
      4.  **保持一致性**: 所有的更新都必须与世界观和角色设定保持严格一致。
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: gameStateSchema
        }
    });
    const jsonText = response.text?.trim();
    if (!jsonText) {
        console.error("Script designer response was empty. Response:", response);
        throw new Error("自由剧本设计师未能生成有效的游戏状态。可能是由于内容安全策略或API错误。");
    }
    return JSON.parse(jsonText) as GameState;
}

// 底层AI助手 2: 世界观管理员
async function worldViewManager(
    originalWorldview: string,
    newGameState: GameState,
    rule: string
): Promise<string> {
    const prompt = `
        ${rule}

        # 原始世界观:
        ${originalWorldview}

        # 最新发生的事件总结:
        "${newGameState.currentEvent}"

        # 任务:
        分析最新发生的事件，判断其中是否包含任何原始世界观中未提及的新设定（例如：新的地点、组织、技术、魔法体系、历史事实等）。如果有，请将这些新设定无缝地、逻辑自洽地整合进原始世界观中，然后返回一个更新后的、完整的世界观文本。如果没有任何新设定，则直接返回原始世界观。

        # 输出要求:
        只返回世界观的文本内容，不要添加任何额外的前缀或解释。
    `;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
    });
    const worldviewText = response.text;
    if (worldviewText === undefined) {
        console.error("Worldview manager response was undefined. Response:", response);
        throw new Error("世界观管理员的响应为空，无法推进。可能是由于内容安全策略或API错误。");
    }
    return worldviewText.trim();
}

// 底层AI助手 3: 内容输出员 (REFACTORED)
async function contentOutputter(
    newGameState: GameState,
    playerInput: string,
    rule: string
): Promise<TurnOutput> {
    const prompt = `
      ${rule}

      # 最新世界状态 (New GameState):
      ${JSON.stringify(newGameState, null, 2)}

      # 玩家的原始输入:
      "${playerInput}"

      # 任务:
      基于最新的世界状态，生成一个结构化的“回合报告”JSON对象。你需要从 New GameState 中提取所有必要信息，并填充到下面的JSON结构中。
      - 'timestamp' 必须是 newGameState.currentTime。
      - 'location' 必须是 newGameState.currentLocation。
      - 'environment' 必须是 newGameState.environmentDescription。
      - 'characters' 数组必须包含 newGameState.characters 中所有角色的信息。你需要根据他们的 'actions', 'appearance' 等字段，为每个人编写 'status' 和 'action' 的描述。
      - 确保输出严格遵守 JSON Schema。
    `;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: turnOutputSchema,
        }
    });
    const jsonText = response.text?.trim();
    if (!jsonText) {
        console.error("Content outputter response was empty. Response:", response);
        throw new Error("内容输出员未能生成有效的回合报告。可能是由于内容安全策略或API错误。");
    }
    return JSON.parse(jsonText) as TurnOutput;
}


// --- NEW ORCHESTRATOR FUNCTION ---

export async function processPlayerAction(
    gameState: GameState,
    playerInput: string,
    rules: AiRules,
    onProgress: (message: string) => void
): Promise<{ newGameState: GameState; turnOutput: TurnOutput; plotLogEntry: string }> {
    try {
        // 步骤 1: "自由剧本设计师" 作为核心，设计剧情并生成新的世界状态
        onProgress('正在调用 [自由剧本设计师]...');
        const designedGameState = await freeScriptDesigner(gameState, playerInput, rules.scriptDesigner);

        // 步骤 2: "世界观管理员" 演化世界观设定
        onProgress('正在调用 [世界观管理员]...');
        const updatedWorldview = await worldViewManager(gameState.worldview, designedGameState, rules.worldviewManager);
        const finalGameState = { ...designedGameState, worldview: updatedWorldview };

        // 步骤 3: "剧情记录员" (非AI) - 生成结构化日志
        const plotLogEntry = `${finalGameState.currentTime}: ${finalGameState.currentEvent}`;

        // 步骤 4: "内容输出员" 生成结构化的回合报告
        onProgress('正在调用 [内容输出员]...');
        const turnOutput = await contentOutputter(finalGameState, playerInput, rules.contentOutputter);

        return { newGameState: finalGameState, turnOutput, plotLogEntry };

    } catch (error) {
        console.error("Error processing multi-agent action with Gemini:", error);
        throw new Error("AI引擎在协作时遇到了问题，请稍后再试。");
    }
}