// MIT License — Copyright (c) 2026 Pablo De Lucca (pixel-agents-hq)
// Source: https://github.com/pixel-agents-hq/pixel-agents
// Adapted for Cyb3rChallenge — SOC Room gameplay layer
export {
  createCharacter,
  getCharacterSprite,
  isReadingTool,
  updateCharacter,
} from './characters';
export type { GameLoopCallbacks } from './gameLoop';
export { startGameLoop } from './gameLoop';
export { OfficeState } from './officeState';
export type { DeleteButtonBounds, EditorRenderState, SelectionRenderState } from './renderer';
export {
  renderDeleteButton,
  renderFrame,
  renderGhostPreview,
  renderGridOverlay,
  renderScene,
  renderSelectionHighlight,
  renderTileGrid,
} from './renderer';
