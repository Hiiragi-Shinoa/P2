import React, { useState, useRef, useEffect } from 'react';
import type { GameState, AiRules, TurnOutput, CharacterTurnInfo } from '../types';
import { processPlayerAction } from '../services/geminiService';
import { saveGame } from '../services/saveGameService';
import LoadingSpinner from './LoadingSpinner';
import SaveGameModal from './SaveGameModal';

interface GameScreenProps {
  gameState: GameState;
  setGameState: (gameState: GameState) => void;
  turnHistory: TurnOutput[];
  setTurnHistory: (history: TurnOutput[] | ((prev: TurnOutput[]) => TurnOutput[])) => void;
  plotLog: string[];
  setPlotLog: (log: string[] | ((prev: string[]) => string[])) => void;
  aiRules: AiRules;
  onReturnToMenu: () => void;
}

// 新增: 回合单元显示组件
const TurnDisplay: React.FC<{ turn: TurnOutput }> = ({ turn }) => {
    return (
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-4 mb-4 animate-fade-in">
            {/* 玩家行动 */}
            <div className="mb-4">
                <p className="text-indigo-300 italic text-lg">{`> ${turn.playerAction}`}</p>
            </div>
            
            {/* 场景信息 */}
            <div className="bg-gray-900/50 p-3 rounded-md border border-gray-700 mb-4">
                <h3 className="font-bold text-indigo-400 mb-2 border-b border-gray-600 pb-1">场景信息</h3>
                <p><strong className="text-gray-400">时间:</strong> {turn.timestamp}</p>
                <p><strong className="text-gray-400">地点:</strong> {turn.location}</p>
                <p className="mt-2"><strong className="text-gray-400">环境:</strong></p>
                <p className="text-gray-300 whitespace-pre-wrap">{turn.environment}</p>
            </div>

            {/* 角色信息 */}
            {turn.characters.map((char, index) => (
                <div key={index} className="mb-3">
                    <h4 className="font-semibold text-xl text-white mb-2" style={{fontFamily: 'serif'}}>{char.name}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        <div className="bg-gray-700/60 p-2 rounded-md">
                            <p className="font-bold text-cyan-300">状态栏</p>
                            <p className="text-gray-300">{char.status}</p>
                        </div>
                        <div className="bg-gray-700/60 p-2 rounded-md">
                            <p className="font-bold text-lime-300">行动栏</p>
                            <p className="text-gray-300">{char.action}</p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};


const GameScreen: React.FC<GameScreenProps> = ({ 
    gameState, setGameState, 
    turnHistory, setTurnHistory, 
    plotLog, setPlotLog, 
    aiRules, onReturnToMenu 
}) => {
  const [playerInput, setPlayerInput] = useState('');
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turnHistory]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerInput.trim() || loadingMessage) return;

    const currentInput = playerInput;
    setPlayerInput('');
    setLoadingMessage('正在分析您的行动...');
    setError(null);
    
    try {
      const result = await processPlayerAction(
        gameState, 
        currentInput, 
        aiRules, 
        (message) => setLoadingMessage(message)
      );
      setGameState(result.newGameState);
      setTurnHistory(prev => [...prev, result.turnOutput]);
      setPlotLog(prev => [...prev, result.plotLogEntry]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '发生未知错误');
      // On error, allow user to retry
      setPlayerInput(currentInput);
    } finally {
      setLoadingMessage(null);
    }
  };
  
  const handleSaveGame = (slotId: string) => {
    saveGame(slotId, gameState, plotLog, turnHistory, aiRules);
    setIsSaveModalOpen(false);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-300 font-sans">
      <header className="flex-shrink-0 bg-gray-800/50 backdrop-blur-sm border-b border-gray-700 p-3 flex justify-between items-center">
        <div>
           <h1 className="text-lg font-bold text-white">{gameState.currentLocation}</h1>
           <p className="text-sm text-gray-400">{gameState.currentTime}</p>
        </div>
        <div className="space-x-2">
            <button onClick={() => setIsSaveModalOpen(true)} className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-md transition-colors">
                保存游戏
            </button>
            <button onClick={onReturnToMenu} className="text-sm bg-red-700 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-md transition-colors">
                返回主菜单
            </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col p-4 md:p-6 overflow-hidden">
        <div className="flex-1 overflow-y-auto pr-4 mb-4 custom-scrollbar">
          {turnHistory.map((turn, index) => (
             <TurnDisplay key={index} turn={turn} />
          ))}
          {loadingMessage && !error && <div className="text-gray-500 italic text-center p-4">{loadingMessage}</div>}
          <div ref={logEndRef} />
        </div>
        <form onSubmit={handleSubmit} className="relative flex-shrink-0">
          <input
            type="text"
            value={playerInput}
            onChange={(e) => setPlayerInput(e.target.value)}
            placeholder={loadingMessage ? loadingMessage : "你想要做什么？"}
            disabled={!!loadingMessage}
            className="w-full bg-gray-800 border-2 border-gray-700 rounded-lg py-3 pl-4 pr-16 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <button type="submit" disabled={!!loadingMessage} className="absolute inset-y-0 right-0 flex items-center pr-4 text-indigo-400 hover:text-indigo-300 disabled:text-gray-500">
            {loadingMessage ? <LoadingSpinner /> : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </form>
         {error && <div className="text-red-400 text-sm mt-2">{error}</div>}
      </main>

      <SaveGameModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        onSave={handleSaveGame}
      />
    </div>
  );
};

export default GameScreen;