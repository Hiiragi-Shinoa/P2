import React from 'react';
import { getAvailableSaveSlots, formatSaveDate } from '../services/saveGameService';

interface SaveGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (slotId: string) => void;
}

const SaveGameModal: React.FC<SaveGameModalProps> = ({ isOpen, onClose, onSave }) => {
  if (!isOpen) return null;

  const slots = getAvailableSaveSlots();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-xl w-full max-w-lg">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">选择一个存档槽位</h2>
        </div>
        
        <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
          {slots.map(slot => (
            <div
              key={slot.id}
              onClick={() => onSave(slot.id)}
              className={`p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                slot.isOccupied 
                ? 'bg-gray-700 hover:bg-indigo-900/50 border border-gray-600 hover:border-indigo-500' 
                : 'bg-green-900/50 hover:bg-green-800/70 border border-green-700 hover:border-green-500'
              }`}
            >
              <p className="font-bold">{`存档槽位 ${slot.id.split('_')[1]}`}</p>
              <p className="text-sm text-gray-400">{formatSaveDate(slot.savedAt)}</p>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-700 flex justify-end">
          <button onClick={onClose} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition-colors">
            取消
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaveGameModal;