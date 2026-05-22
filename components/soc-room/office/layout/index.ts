// MIT License — Copyright (c) 2026 Pablo De Lucca (pixel-agents-hq)
// Source: https://github.com/pixel-agents-hq/pixel-agents
// Adapted for Cyb3rChallenge — SOC Room gameplay layer
export type { CatalogEntryWithCategory, FurnitureCategory } from './furnitureCatalog';
export { FURNITURE_CATEGORIES, getCatalogByCategory, getCatalogEntry } from './furnitureCatalog';
export {
  createDefaultLayout,
  deserializeLayout,
  getBlockedTiles,
  getSeatTiles,
  layoutToFurnitureInstances,
  layoutToSeats,
  layoutToTileMap,
  serializeLayout,
} from './layoutSerializer';
export { findPath, getWalkableTiles, isWalkable } from './tileMap';
