import React, { useState } from 'react';
import type { GameState, Character, SaveFile } from '../types';

interface DataViewerScreenProps {
  saveFile: SaveFile;
  onBack: () => void;
}

const DataViewerScreen: React.FC<DataViewerScreenProps> = ({ saveFile, onBack }) => {
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  
  const { gameState, plotLog } = saveFile;
  const selectedCharacter = gameState.characters.find(c => c.id === selectedCharacterId) || null;

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-300 font-sans">
        <header className="flex-shrink-0 bg-gray-800/50 backdrop-blur-sm border-b border-gray-700 p-3 flex justify-between items-center">
            <h1 className="text-xl font-bold text-indigo-300">游戏数据浏览器</h1>
            <button onClick={onBack} className="text-sm bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors">
            &larr; 返回
            </button>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
             {selectedCharacter ? (
                <CharacterDetailView character={selectedCharacter} onBack={() => setSelectedCharacterId(null)} />
            ) : (
                <MainDataView 
                    gameState={gameState} 
                    plotLog={plotLog}
                    onSelectCharacter={setSelectedCharacterId} 
                />
            )}
        </main>
    </div>
  );
};

const MainDataView: React.FC<{
    gameState: GameState, 
    plotLog: string[],
    onSelectCharacter: (id: string) => void
}> = ({ gameState, plotLog, onSelectCharacter }) => (
    <div className="space-y-6 max-w-4xl mx-auto">
        <InfoCard title="世界观" content={gameState.worldview} />
        <InfoCard title="当前进度：时间" content={gameState.currentTime} />
        <InfoCard title="当前进度：地点" content={gameState.currentLocation} />
        <InfoCard title="当前进度：环境" content={gameState.environmentDescription} />
        <InfoCard title="当前进度：最近发生的事件" content={gameState.currentEvent} />
        <DataSection title="角色列表">
          {gameState.characters.map(char => (
            <div key={char.id} className="bg-gray-800 p-3 rounded-lg mb-2 hover:bg-gray-700 cursor-pointer transition-colors" onClick={() => onSelectCharacter(char.id)}>
              <p className="font-bold">{char.name} {char.id === gameState.playerCharacterId && <span className="text-xs text-indigo-400">(玩家)</span>}</p>
              <p className="text-sm text-gray-400 truncate">{char.actions}</p>
            </div>
          ))}
        </DataSection>
         <DataSection title="剧情日志 (Plot Log)">
            {plotLog && plotLog.length > 0 ? (
                <div className="bg-gray-800 p-4 rounded-lg max-h-64 overflow-y-auto">
                    {plotLog.map((entry, idx) => (
                        <p key={idx} className="text-sm text-gray-400 border-b border-gray-700 py-1 font-mono">{entry}</p>
                    ))}
                </div>
            ) : <p className="text-gray-500 italic text-sm">暂无剧情日志</p>}
        </DataSection>
        <DataSection title="剧情伏笔">
            {gameState.plotMemory.length > 0 ? gameState.plotMemory.map(plot => (
                <div key={plot.id} className="bg-gray-800 p-3 rounded-lg mb-2">
                    <p className="font-semibold">{plot.description}</p>
                    <p className={`text-sm ${plot.triggered ? 'text-green-400' : 'text-yellow-400'}`}>状态: {plot.triggered ? '已触发' : '未触发'}</p>
                </div>
            )) : <p className="text-gray-500 italic text-sm">暂无伏笔</p>}
        </DataSection>
    </div>
);

const CharacterDetailView: React.FC<{character: Character, onBack: () => void}> = ({ character, onBack }) => (
    <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-indigo-400 hover:text-indigo-300 mb-4">&larr; 返回角色列表</button>
        <h3 className="text-3xl font-bold text-white mb-4" style={{fontFamily: 'serif'}}>{character.name}</h3>
        <div className="space-y-4">
            <InfoCard title="当前状态" content={character.actions} />
            <InfoCard title="当前位置" content={character.location} />
            <InfoCard title="外貌" content={character.appearance} />
            <InfoCard title="人设档案 (角色设定)" content={character.profile} />
            <InfoCard title="行为模式" content={character.behaviorModel} />
            <DataSection title="短期记忆 (最近经历)">
                 {character.shortTermMemories.length > 0 ? [...character.shortTermMemories].reverse().map((memory, idx) => (
                    <div key={idx} className="bg-gray-800 p-3 rounded-lg mb-2 border-l-4 border-cyan-500/50">
                        <p className="font-semibold text-cyan-300">{memory.content} <span className="text-xs text-gray-400">({memory.timestamp})</span></p>
                    </div>
                 )) : <p className="text-gray-500 italic text-sm">暂无短期记忆</p>}
            </DataSection>
            <DataSection title="长期记忆 (核心记忆)">
                 {character.longTermMemories.length > 0 ? [...character.longTermMemories].sort((a,b) => b.importance - a.importance).map(memory => (
                    <div key={memory.index} className="bg-gray-800 p-3 rounded-lg mb-2 border-l-4 border-indigo-500/50">
                        <p className="font-semibold text-indigo-300">{memory.index} <span className="text-xs text-gray-400">(重要性: {memory.importance})</span></p>
                        <p className="text-sm text-gray-400">{memory.content}</p>
                    </div>
                 )) : <p className="text-gray-500 italic text-sm">暂无长期记忆</p>}
            </DataSection>
        </div>
    </div>
);


const DataSection: React.FC<{title: string, children: React.ReactNode}> = ({title, children}) => (
    <div>
        <h3 className="text-xl font-semibold text-indigo-400 border-b border-gray-700 pb-2 mb-3">{title}</h3>
        {children}
    </div>
);

const InfoCard: React.FC<{title: string, content: string}> = ({title, content}) => (
    <div>
        <h3 className="text-xl font-semibold text-indigo-400 border-b border-gray-700 pb-2 mb-3">{title}</h3>
        <p className="text-gray-300 bg-gray-800 p-4 rounded-lg mt-1 whitespace-pre-wrap leading-relaxed">{content}</p>
    </div>
);

export default DataViewerScreen;