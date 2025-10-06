import React from 'react';
import { GameScreen } from '../types';
import { getSaveSlots } from '../services/saveGameService';

interface StartScreenProps {
  setScreen: (screen: GameScreen) => void;
  onContinueGame: () => void;
  onBrowseData: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ setScreen, onContinueGame, onBrowseData }) => {
  const hasSaves = getSaveSlots().length > 0;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-4">
      <div className="text-center">
        <h1 className="text-5xl font-extrabold text-white mb-2 tracking-wider" style={{ fontFamily: 'serif' }}>
          AI 文字 RPG
        </h1>
        <p className="text-gray-400 mb-12">一个由 Gemini 驱动的无限故事引擎</p>
      </div>
      <div className="space-y-4 w-full max-w-xs">
        <button
          onClick={() => setScreen(GameScreen.Setup)}
          className="w-full bg-indigo-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-75 transition-transform transform hover:scale-105"
        >
          开始新游戏
        </button>
        <button
          onClick={onContinueGame}
          disabled={!hasSaves}
          className="w-full bg-gray-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-75 transition-transform transform hover:scale-105 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed disabled:transform-none"
        >
          {hasSaves ? '继续游戏' : '无存档记录'}
        </button>
        <button
          onClick={onBrowseData}
          disabled={!hasSaves}
          className="w-full bg-gray-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-75 transition-transform transform hover:scale-105 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed disabled:transform-none"
        >
          {hasSaves ? '游戏数据' : '无存档记录'}
        </button>
        <button
          onClick={() => setScreen(GameScreen.Settings)}
          className="w-full bg-gray-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-75 transition-transform transform hover:scale-105"
        >
          设置
        </button>
      </div>
    </div>
  );
};

export default StartScreen;