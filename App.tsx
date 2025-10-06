import React, { useState, useEffect } from 'react';
import type { GameState, AiRules, SaveFile, TurnOutput } from './types';
import { GameScreen } from './types';
import StartScreen from './components/StartScreen';
import GameSetupScreen from './components/GameSetupScreen';
import GameScreenComponent from './components/GameScreen';
import SaveSlotSelectionScreen from './components/SaveSlotSelectionScreen';
import DataViewerScreen from './components/DataViewerScreen';
import SettingsScreen from './components/SettingsScreen';
import { getInitialAiRules, saveStoredAiRules } from './services/saveGameService';

function App() {
  const [screen, setScreen] = useState<GameScreen>(GameScreen.Start);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [turnHistory, setTurnHistory] = useState<TurnOutput[]>([]);
  const [plotLog, setPlotLog] = useState<string[]>([]);
  const [activeAiRules, setActiveAiRules] = useState<AiRules>(getInitialAiRules());
  // Used for the independent data viewer - now holds the whole save file
  const [viewingSaveFile, setViewingSaveFile] = useState<SaveFile | null>(null);

  const handleReturnToStart = () => {
    setGameState(null);
    setTurnHistory([]);
    setPlotLog([]);
    setViewingSaveFile(null);
    setActiveAiRules(getInitialAiRules()); 
    setScreen(GameScreen.Start);
  };
  
  const handleGameLoaded = (saveFile: SaveFile) => {
    setGameState(saveFile.gameState);
    setTurnHistory(saveFile.turnHistory);
    setPlotLog(saveFile.plotLog);
    setActiveAiRules(saveFile.aiRules); 
    setScreen(GameScreen.Playing);
  };
  
  const handleViewData = (saveFile: SaveFile) => {
      setViewingSaveFile(saveFile);
      setScreen(GameScreen.ViewingData);
  };
  
  const handleSaveSettings = (newRules: AiRules) => {
      saveStoredAiRules(newRules);
      if (!gameState) {
          setActiveAiRules(newRules);
      }
      setScreen(GameScreen.Start);
  }

  const renderScreen = () => {
    switch (screen) {
      case GameScreen.Start:
        return <StartScreen 
                  setScreen={setScreen} 
                  onContinueGame={() => setScreen(GameScreen.LoadGame)}
                  onBrowseData={() => setScreen(GameScreen.DataBrowser)}
                />;
      case GameScreen.Setup:
        return <GameSetupScreen 
                  setScreen={setScreen} 
                  setGameState={setGameState} 
                  setTurnHistory={setTurnHistory}
                  setPlotLog={setPlotLog}
                  aiRules={activeAiRules}
                />;
      case GameScreen.Playing:
        if (gameState) {
          return <GameScreenComponent 
                    gameState={gameState} 
                    setGameState={setGameState} 
                    turnHistory={turnHistory} 
                    setTurnHistory={setTurnHistory}
                    plotLog={plotLog}
                    setPlotLog={setPlotLog}
                    aiRules={activeAiRules}
                    onReturnToMenu={handleReturnToStart}
                  />;
        }
        return <StartScreen setScreen={setScreen} onContinueGame={() => setScreen(GameScreen.LoadGame)} onBrowseData={() => setScreen(GameScreen.DataBrowser)} />;
      case GameScreen.LoadGame:
        return <SaveSlotSelectionScreen 
                  mode="load"
                  onBack={handleReturnToStart}
                  onSlotSelected={handleGameLoaded}
                />;
      case GameScreen.DataBrowser:
        return <SaveSlotSelectionScreen 
                  mode="view"
                  onBack={handleReturnToStart}
                  onSlotSelected={handleViewData}
                />;
      case GameScreen.ViewingData:
        if (viewingSaveFile) {
            return <DataViewerScreen saveFile={viewingSaveFile} onBack={() => setScreen(GameScreen.DataBrowser)} />
        }
        return <SaveSlotSelectionScreen mode="view" onBack={handleReturnToStart} onSlotSelected={handleViewData} />;
      case GameScreen.Settings:
        return <SettingsScreen
                  onBack={() => setScreen(GameScreen.Start)}
                  onSave={handleSaveSettings}
                />;
      default:
        return <StartScreen setScreen={setScreen} onContinueGame={() => setScreen(GameScreen.LoadGame)} onBrowseData={() => setScreen(GameScreen.DataBrowser)} />;
    }
  };

  return (
    <div className="App">
      {renderScreen()}
    </div>
  );
}

export default App;