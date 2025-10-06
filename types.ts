export interface Memory {
  index: string; // 索引，例如 "初次见到公主"
  content: string; // 记忆内容
  importance: number; // 重要性 (1-10)
}

// 新增：短期记忆，用于记录近期发生的具体事件
export interface ShortTermMemory {
    timestamp: string; // 事件发生的游戏时间
    content: string; // 事件的简短描述
}

export interface Character {
  id: string; // 唯一ID
  name: string; // 姓名
  profile: string; // 人物设定档案 (角色设定)
  longTermMemories: Memory[]; // 长期记忆区
  shortTermMemories: ShortTermMemory[]; // 新增：短期记忆区
  behaviorModel: string; 
  location: string; // 当前位置
  appearance: string; // 外形
  actions: string; // 动作姿势
  interactions: string; // 相关交互
}

export interface PlotPoint {
  id: string;
  description: string; // 伏笔或剧情点描述
  triggered: boolean;
}

// 重构：GameData -> GameState，更准确地反映其作为世界某一时刻快照的本质
export interface GameState {
  // 1. 世界观设定
  worldview: string; 

  // 2. 角色信息 (包含在内)
  characters: Character[]; 
  playerCharacterId: string;

  // 剧情伏笔
  plotMemory: PlotPoint[];
  
  // 4. 当前进度
  currentTime: string;
  currentLocation: string;
  environmentDescription: string;
  currentEvent: string; // 新增：对当前最新发生的事件的简短总结
  otherInfo: string; // 其它信息
}

export enum GameScreen {
  Start,
  Setup,
  Playing,
  LoadGame,
  DataBrowser,
  ViewingData,
  Settings,
}

// 重构：AI规则以匹配新的底层助手
export interface AiRules {
  scriptDesigner: string;
  worldviewManager: string;
  contentOutputter: string;
  randomGenerator: string;
}

// --- 新增：结构化回合输出类型 ---
export interface CharacterTurnInfo {
  name: string;
  status: string; // "位置、姿势动作、衣着状态、....."
  action: string; // "发言内容，外在表现"
}

export interface TurnOutput {
  playerAction: string; // 玩家的输入
  timestamp: string; // "具体时间（年月日时分秒）"
  location: string; // "具体地点"
  environment: string; // "周围环境"
  characters: CharacterTurnInfo[];
}
// --- 结束 ---


// --- 新增：随机生成设定类型 ---
export interface GeneratedSetup {
  style: string;
  worldview: string;
  characters: { profile: string }[];
  opening: string;
}


// 重构：SaveFile，区分剧情日志和故事叙述
export interface SaveFile {
  gameState: GameState;
  // 3. 已发生剧情 (结构化日志)
  plotLog: string[]; 
  // 结构化的回合历史
  turnHistory: TurnOutput[]; 
  aiRules: AiRules;
  savedAt: string;
}

export interface SaveSlot {
    id: string;
    savedAt: string;
    playerCharacterName?: string;
    currentLocation?: string;
}