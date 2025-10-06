import React from 'react';
import type { SaveFile } from '../types';
import { getSaveSlots, loadGame, formatSaveDate } from '../services/saveGameService';

interface SaveSlotSelectionScreenProps {
  mode: 'load' | 'view';
  onBack: () => void;
  onSlotSelected: (saveFile: SaveFile) => void;
}

const SaveSlotSelectionScreen: React.FC<SaveSlotSelectionScreenProps> = ({ mode, onBack, onSlotSelected }) => {
  const saveSlots = getSaveSlots();
  const title = mode === 'load' ? '继续游戏' : '选择存档以查看数据';

  const handleSelect = (slotId: string) => {
    const data = loadGame(slotId);
    if (data) {
      onSlotSelected(data);
    } else {
      alert("加载存档失败！");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-white" style={{ fontFamily: 'serif' }}>
            {title}
          </h1>
        </div>
        
        <div className="space-y-4 mb-8">
          {saveSlots.length > 0 ? (
            saveSlots.map(slot => (
              <div
                key={slot.id}
                onClick={() => handleSelect(slot.id)}
                className="bg-gray-800 border border-gray-700 rounded-lg p-4 cursor-pointer hover:bg-gray-700 hover:border-indigo-500 transition-all duration-200"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold text-lg text-indigo-300">存档 {slot.id.split('_')[1]}</p>
                    <p className="text-sm text-gray-400">{slot.playerCharacterName} @ {slot.currentLocation}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">{formatSaveDate(slot.savedAt)}</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-500">没有找到任何存档。</p>
          )}
        </div>

        <div className="text-center">
          <button
            onClick={onBack}
            className="bg-gray-600 text-white font-bold py-2 px-6 rounded-lg shadow-lg hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-opacity-75 transition-transform transform hover:scale-105"
          >
            返回主菜单
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaveSlotSelectionScreen;