import React, { useState } from 'react';
import { type GameState, type AiRules, GameScreen, type TurnOutput, type GeneratedSetup } from '../types';
import { initializeGame, generateRandomSetup } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

interface GameSetupScreenProps {
  setScreen: (screen: GameScreen) => void;
  setGameState: (gameState: GameState) => void;
  setTurnHistory: (history: TurnOutput[]) => void;
  setPlotLog: (log: string[]) => void;
  aiRules: AiRules;
}

const SetupInput: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; placeholder: string; rows?: number; isOptional?: boolean }> = ({ label, value, onChange, placeholder, rows = 3, isOptional = false }) => (
    <div className="mb-6">
        <label className="block text-indigo-300 text-sm font-bold mb-2">{label} {isOptional && <span className="text-gray-400 text-xs">(可跳过)</span>}</label>
        <textarea
            className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-gray-200 leading-tight focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            rows={rows}
        />
    </div>
);

const GameSetupScreen: React.FC<GameSetupScreenProps> = ({ setScreen, setGameState, setTurnHistory, setPlotLog, aiRules }) => {
  const [setupMode, setSetupMode] = useState<'choice' | 'custom' | 'random'>('choice');
  
  // Common states
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Custom setup states
  const [customStep, setCustomStep] = useState(1);
  const [style, setStyle] = useState('');
  const [worldview, setWorldview] = useState('在一个名为“永夜之地”的大陆，太阳已经消失了数百年，世界被一种名为“暗影”的神秘力量侵蚀。各个王国在永恒的暮色中挣扎求生。');
  const [playerProfile, setPlayerProfile] = useState('一个失忆的流浪骑士，身上携带着一把刻有古老符文的断剑。他性格坚毅，但对自己的过去一无所知，正在寻找真相。');
  const [npcProfiles, setNpcProfiles] = useState(['']);
  const [opening, setOpening] = useState('在一个破败的酒馆里，你从一张油腻的桌子上醒来，头痛欲裂。窗外是永不停歇的冷雨，一个神秘的斗篷人坐在角落里注视着你。');
  
  // Random setup states
  const [atmosphere, setAtmosphere] = useState('');
  const [theme, setTheme] = useState('');
  const [additions, setAdditions] = useState('');
  const [generatedSetup, setGeneratedSetup] = useState<GeneratedSetup | null>(null);


  const startGame = async (gameStyle: string, gameWorldview: string, gameCharacters: { profile: string }[], gameOpening: string) => {
    if (!gameWorldview || !gameOpening || gameCharacters.some(c => !c.profile)) {
        setError("世界观、主角设定和开局场景是必需的。");
        return;
    }
    setLoadingMessage("普通调用API中...");
    setError(null);
    try {
        const initialGameState = await initializeGame(gameStyle, gameWorldview, gameCharacters, gameOpening);
        setGameState(initialGameState);
        
        const initialTurn: TurnOutput = {
            playerAction: "故事开始",
            timestamp: initialGameState.currentTime,
            location: initialGameState.currentLocation,
            environment: initialGameState.environmentDescription,
            characters: initialGameState.characters.map(c => ({
                name: c.name,
                status: `${c.appearance} ${c.actions}`,
                action: c.id === initialGameState.playerCharacterId ? "刚刚苏醒，正在观察四周。" : "正在进行自己的行动。"
            }))
        };
        
        setTurnHistory([initialTurn]);
        setPlotLog([`${initialGameState.currentTime}: 故事的开端。`]);
        setScreen(GameScreen.Playing);
    } catch (err) {
        setError(err instanceof Error ? err.message : "发生未知错误");
    } finally {
        setLoadingMessage(null);
    }
  };

  const handleRandomGenerate = async (reroll = false) => {
    if (!reroll && (!atmosphere || !theme)) {
        setError("“氛围”和“主题”是生成设定的必需项。");
        return;
    }
    setLoadingMessage("正在调用 [随机世界生成器]...");
    setError(null);
    setGeneratedSetup(null);
    try {
        const result = await generateRandomSetup(atmosphere, theme, additions, aiRules.randomGenerator);
        setGeneratedSetup(result);
    } catch (err) {
        setError(err instanceof Error ? err.message : "发生未知错误");
    } finally {
        setLoadingMessage(null);
    }
  };
  
  const renderChoiceScreen = () => (
    <div className="text-center">
      <h2 className="text-4xl font-bold text-white mb-4" style={{ fontFamily: 'serif' }}>创建你的世界</h2>
      <p className="text-gray-400 mb-10">选择一种方式来开启你的史诗旅程</p>
      <div className="flex flex-col md:flex-row gap-6 justify-center">
        <button onClick={() => setSetupMode('custom')} className="bg-indigo-600 text-white font-bold py-4 px-8 rounded-lg shadow-lg hover:bg-indigo-500 transition-all transform hover:scale-105">
          <span className="text-xl">自定义开始</span>
          <p className="text-sm text-indigo-200 font-normal">精雕细琢你的专属世界</p>
        </button>
        <button onClick={() => setSetupMode('random')} className="bg-teal-600 text-white font-bold py-4 px-8 rounded-lg shadow-lg hover:bg-teal-500 transition-all transform hover:scale-105">
          <span className="text-xl">随机开始</span>
          <p className="text-sm text-teal-200 font-normal">让AI为你带来无限可能</p>
        </button>
      </div>
    </div>
  );

  const renderCustomSetup = () => {
    const totalSteps = 5;
    const nextStep = () => setCustomStep(s => Math.min(s + 1, totalSteps));
    const prevStep = () => setCustomStep(s => Math.max(s - 1, 1));
    
    const handleAddNpc = () => setNpcProfiles([...npcProfiles, '']);
    const handleNpcChange = (index: number, value: string) => {
        const newNpcs = [...npcProfiles];
        newNpcs[index] = value;
        setNpcProfiles(newNpcs);
    };

    const handleCustomStart = () => {
        const characters = [{ profile: playerProfile }, ...npcProfiles.filter(p => p.trim() !== '').map(p => ({ profile: p }))];
        startGame(style || "无特定风格", worldview, characters, opening);
    }

    return (
      <div>
        <h2 className="text-3xl font-bold text-center text-white mb-2" style={{ fontFamily: 'serif' }}>自定义世界</h2>
        <p className="text-center text-gray-400 mb-6">步骤 {customStep} / {totalSteps}</p>

        {error && <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg mb-4">{error}</div>}

        {customStep === 1 && <SetupInput label="游戏风格" value={style} onChange={(e) => setStyle(e.target.value)} placeholder="例如：赛博朋克、黑暗奇幻、太空歌剧..." isOptional={true} />}
        {customStep === 2 && <SetupInput label="初始世界观" value={worldview} onChange={(e) => setWorldview(e.target.value)} placeholder="描述你的世界的基本设定、历史和规则。" rows={5} />}
        {customStep === 3 && <SetupInput label="你的设定 (主角)" value={playerProfile} onChange={(e) => setPlayerProfile(e.target.value)} placeholder="描述你所扮演角色的背景、性格和目标。" rows={4} />}
        {customStep === 4 && (
            <div className="mb-6">
                <label className="block text-indigo-300 text-sm font-bold mb-2">主要角色设定 <span className="text-gray-400 text-xs">(可跳过)</span></label>
                {npcProfiles.map((profile, index) => (
                    <textarea key={index} className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-gray-200 leading-tight focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2" value={profile} onChange={(e) => handleNpcChange(index, e.target.value)} placeholder={`角色 ${index + 2} 的人设...`} rows={3} />
                ))}
                <button onClick={handleAddNpc} className="text-indigo-400 hover:text-indigo-300 text-sm">+ 添加更多角色</button>
            </div>
        )}
        {customStep === 5 && <SetupInput label="开局场景" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="描述游戏开始时的第一个场景。" rows={4} />}

        <div className="flex justify-between mt-8">
            <button onClick={customStep === 1 ? () => setSetupMode('choice') : prevStep} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">返回</button>
            {customStep < totalSteps ? (
                <button onClick={nextStep} className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-500 transition-colors">下一步</button>
            ) : (
                <button onClick={handleCustomStart} disabled={!!loadingMessage} className="bg-green-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-green-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition-transform transform hover:scale-105 disabled:bg-gray-600 disabled:cursor-wait">
                    {loadingMessage ? <div className="flex justify-center items-center"><LoadingSpinner /> {loadingMessage}</div> : "开启史诗"}
                </button>
            )}
        </div>
      </div>
    );
  };
  
  const renderRandomSetup = () => (
     <div>
        <h2 className="text-3xl font-bold text-center text-white mb-6" style={{ fontFamily: 'serif' }}>随机生成世界</h2>
        
        {error && <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg mb-4">{error}</div>}

        {!generatedSetup && !loadingMessage && (
            <div>
                <SetupInput label="你想要什么氛围？" value={atmosphere} onChange={(e) => setAtmosphere(e.target.value)} placeholder="例如：悬疑、悲壮、轻松、恐怖..." />
                <SetupInput label="你喜欢什么主题？" value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="例如：复仇、探索、成长、生存..." />
                <SetupInput label="还有什么其它补充吗？" value={additions} onChange={(e) => setAdditions(e.target.value)} placeholder="例如：包含龙、发生在海上、不要有魔法..." isOptional={true} />
                <div className="flex justify-between mt-8">
                    <button onClick={() => setSetupMode('choice')} className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-gray-500 transition-colors">返回</button>
                    <button onClick={() => handleRandomGenerate(false)} className="bg-teal-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-teal-500 transition-transform transform hover:scale-105">生成设定</button>
                </div>
            </div>
        )}
        
        {loadingMessage && !generatedSetup && <div className="text-center p-8"><div className="flex justify-center items-center"><LoadingSpinner /> {loadingMessage}</div></div>}

        {generatedSetup && (
            <div className="animate-fade-in">
                <h3 className="text-2xl text-center text-teal-300 mb-4">你抽到的设定如下：</h3>
                <div className="space-y-4 max-h-[60vh] overflow-y-auto p-4 bg-gray-900/50 rounded-lg border border-gray-700">
                    <div className="p-3 bg-gray-800 rounded-md"><strong>风格:</strong> {generatedSetup.style}</div>
                    <div className="p-3 bg-gray-800 rounded-md"><strong>世界观:</strong> <p className="whitespace-pre-wrap mt-1 text-gray-300">{generatedSetup.worldview}</p></div>
                    <div className="p-3 bg-gray-800 rounded-md"><strong>角色:</strong> {generatedSetup.characters.map((c, i) => <p key={i} className="whitespace-pre-wrap mt-1 text-gray-300 border-b border-gray-700 pb-2 mb-2"><strong>{i===0? '(主角) ': ''}</strong>{c.profile}</p>)}</div>
                    <div className="p-3 bg-gray-800 rounded-md"><strong>开局:</strong> <p className="whitespace-pre-wrap mt-1 text-gray-300">{generatedSetup.opening}</p></div>
                </div>
                <div className="flex flex-wrap justify-center gap-4 mt-6">
                    <button onClick={() => {setGeneratedSetup(null); setError(null);}} className="bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500 transition-colors">返回修改</button>
                    <button onClick={() => handleRandomGenerate(true)} className="bg-yellow-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors">重新生成</button>
                    <button onClick={() => startGame(generatedSetup.style, generatedSetup.worldview, generatedSetup.characters, generatedSetup.opening)} disabled={!!loadingMessage} className="bg-green-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-green-500 transition-transform transform hover:scale-105 disabled:bg-gray-600 disabled:cursor-wait">
                         {loadingMessage ? <div className="flex justify-center items-center"><LoadingSpinner /> {loadingMessage}</div> : "使用此设定开始"}
                    </button>
                </div>
            </div>
        )}
     </div>
  );

  return (
    <div className="min-h-screen bg-gray-900 flex justify-center items-center p-4">
      <div className="w-full max-w-3xl bg-gray-800/50 backdrop-blur-sm p-8 rounded-2xl shadow-2xl border border-gray-700">
        {setupMode === 'choice' && renderChoiceScreen()}
        {setupMode === 'custom' && renderCustomSetup()}
        {setupMode === 'random' && renderRandomSetup()}
      </div>
    </div>
  );
};

export default GameSetupScreen;