import React, { useState } from 'react';
import type { AiRules } from '../types';
import { getInitialAiRules } from '../services/saveGameService';

interface SettingsScreenProps {
  onBack: () => void;
  onSave: (newRules: AiRules) => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack, onSave }) => {
  const [rules, setRules] = useState<AiRules>(getInitialAiRules());
  const [saveMessage, setSaveMessage] = useState('');

  const handleRuleChange = (key: keyof AiRules, value: string) => {
    setRules(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    onSave(rules);
    setSaveMessage('规则已成功保存！新游戏将使用此设定。');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-300 p-4">
      <header className="flex-shrink-0 p-3 flex justify-between items-center border-b border-gray-700">
        <div>
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'serif' }}>
            AI 助手规则
          </h1>
          <p className="text-gray-400">配置底层 AI 专家的行为模式</p>
        </div>
        <button onClick={onBack} className="text-sm bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors">
            &larr; 返回主菜单
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-7xl mx-auto">
          
          <div className="md:col-span-2">
             <RuleTextarea 
                label="核心: 自由剧本设计师"
                description="游戏世界的驱动核心。负责设计剧情、推进事件，并生成更新后的完整游戏数据。"
                value={rules.scriptDesigner}
                onChange={e => handleRuleChange('scriptDesigner', e.target.value)}
                rows={12}
             />
          </div>
          
          <div className="md:col-span-2">
             <RuleTextarea 
                label="新增: 随机世界生成器"
                description="在“随机开始”模式下，根据玩家输入的关键词生成完整的游戏开局设定。"
                value={rules.randomGenerator}
                onChange={e => handleRuleChange('randomGenerator', e.target.value)}
                rows={10}
             />
          </div>

          <RuleTextarea 
            label="世界观管理员"
            description="负责分析新剧情，并将其中出现的新设定（地点、人物、 lore等）扩充到世界观中。"
            value={rules.worldviewManager}
            onChange={e => handleRuleChange('worldviewManager', e.target.value)}
            rows={10}
          />
          <RuleTextarea 
            label="内容输出员"
            description="负责将冰冷的游戏数据，渲染成给玩家看的、文笔优美的故事。"
            value={rules.contentOutputter}
            onChange={e => handleRuleChange('contentOutputter', e.target.value)}
            rows={10}
          />
        </div>
      </main>

      <footer className="flex-shrink-0 p-4 border-t border-gray-700 flex justify-end items-center space-x-4">
        {saveMessage && <p className="text-green-400 text-sm italic">{saveMessage}</p>}
        <button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-6 rounded-lg transition-colors">
          保存规则
        </button>
      </footer>
    </div>
  );
};

const RuleTextarea: React.FC<{
  label: string;
  description: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
}> = ({ label, description, value, onChange, rows=10 }) => (
  <div className="flex flex-col">
    <label className="block text-indigo-300 text-sm font-bold mb-1">{label}</label>
    <p className="text-xs text-gray-400 mb-2">{description}</p>
    <textarea
      className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-gray-200 leading-tight focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
      value={value}
      onChange={onChange}
      rows={rows}
    />
  </div>
);

export default SettingsScreen;