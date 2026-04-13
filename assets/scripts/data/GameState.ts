import { BlockData } from './BlockData';

/**
 * 游戏状态枚举
 */
export enum GameStatus {
  MENU = 'menu',      // 主菜单
  PLAYING = 'playing', // 游戏中
  PAUSED = 'paused',   // 暂停
  GAME_OVER = 'game_over' // 游戏结束
}

/**
 * 游戏难度级别
 */
export enum DifficultyLevel {
  EASY = 'easy',    // 简单
  NORMAL = 'normal', // 普通
  HARD = 'hard'     // 困难
}

/**
 * 游戏状态接口
 */
export interface GameState {
  // 游戏状态
  status: GameStatus;
  difficulty: DifficultyLevel;

  // 游戏数据
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  currentHeight: number;    // 当前堆叠高度（层数）
  maxHeight: number;        // 历史最高高度

  // 连击系统
  comboCount: number;
  comboMultiplier: number;
  maxCombo: number;

  // 方块相关
  blocksCaught: number;
  blocksMissed: number;
  blocksInPlay: BlockData[];
  nextBlockType?: number;   // 下一个方块类型（预览）

  // 推车状态
  cartPosition: number;     // 推车位置（x坐标）
  cartWidth: number;        // 推车宽度
  cartSpeed: number;        // 推车移动速度

  // 时间相关
  gameStartTime: number;    // 游戏开始时间戳
  lastBlockTime: number;    // 最后一个方块生成时间
  gameDuration: number;     // 游戏持续时间（秒）

  // 物理参数
  gravity: number;          // 重力加速度
  blockFallSpeed: number;   // 方块下落速度

  // 游戏设置
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
}

/**
 * 初始游戏状态
 */
export const INITIAL_GAME_STATE: GameState = {
  // 游戏状态
  status: GameStatus.MENU,
  difficulty: DifficultyLevel.NORMAL,

  // 游戏数据
  score: 0,
  highScore: 0,
  lives: 5,
  maxLives: 5,
  currentHeight: 0,
  maxHeight: 0,

  // 连击系统
  comboCount: 0,
  comboMultiplier: 1.0,
  maxCombo: 0,

  // 方块相关
  blocksCaught: 0,
  blocksMissed: 0,
  blocksInPlay: [],
  nextBlockType: undefined,

  // 推车状态
  cartPosition: 0,
  cartWidth: 150,
  cartSpeed: 300,

  // 时间相关
  gameStartTime: 0,
  lastBlockTime: 0,
  gameDuration: 0,

  // 物理参数
  gravity: 9.8,
  blockFallSpeed: 100,

  // 游戏设置
  soundEnabled: true,
  musicEnabled: true,
  vibrationEnabled: false
};

/**
 * 创建新游戏状态
 */
export function createNewGameState(difficulty: DifficultyLevel = DifficultyLevel.NORMAL): GameState {
  const baseState = { ...INITIAL_GAME_STATE };

  // 根据难度调整参数
  switch (difficulty) {
    case DifficultyLevel.EASY:
      baseState.lives = 7;
      baseState.maxLives = 7;
      baseState.blockFallSpeed = 80;
      baseState.gravity = 8.0;
      break;
    case DifficultyLevel.HARD:
      baseState.lives = 3;
      baseState.maxLives = 3;
      baseState.blockFallSpeed = 120;
      baseState.gravity = 11.0;
      break;
  }

  baseState.difficulty = difficulty;
  baseState.gameStartTime = Date.now();
  baseState.lastBlockTime = Date.now();

  return baseState;
}

/**
 * 更新游戏分数
 */
export function updateScore(
  state: GameState,
  points: number,
  isCombo: boolean = false
): GameState {
  let newScore = state.score + points;

  if (isCombo) {
    // 连击加成
    newScore = Math.floor(points * state.comboMultiplier);
  }

  const newHighScore = Math.max(state.highScore, newScore);

  return {
    ...state,
    score: newScore,
    highScore: newHighScore
  };
}

/**
 * 更新连击系统
 */
export function updateCombo(state: GameState, success: boolean): GameState {
  if (success) {
    // 成功接住方块，增加连击
    const newComboCount = state.comboCount + 1;
    const newComboMultiplier = 1.0 + Math.floor(newComboCount / 5) * 0.1;
    const newMaxCombo = Math.max(state.maxCombo, newComboCount);

    return {
      ...state,
      comboCount: newComboCount,
      comboMultiplier: Math.min(newComboMultiplier, 3.0),
      maxCombo: newMaxCombo
    };
  } else {
    // 连击中断
    return {
      ...state,
      comboCount: 0,
      comboMultiplier: 1.0
    };
  }
}

/**
 * 更新生命值
 */
export function updateLives(state: GameState, delta: number): GameState {
  const newLives = Math.max(0, Math.min(state.maxLives, state.lives + delta));

  return {
    ...state,
    lives: newLives
  };
}

/**
 * 更新堆叠高度
 */
export function updateHeight(state: GameState, newHeight: number): GameState {
  const newMaxHeight = Math.max(state.maxHeight, newHeight);

  return {
    ...state,
    currentHeight: newHeight,
    maxHeight: newMaxHeight
  };
}

/**
 * 更新游戏时间
 */
export function updateGameTime(state: GameState): GameState {
  const currentTime = Date.now();
  const gameDuration = (currentTime - state.gameStartTime) / 1000;

  return {
    ...state,
    gameDuration
  };
}

/**
 * 检查游戏是否结束
 */
export function isGameOver(state: GameState): boolean {
  return state.lives <= 0 || state.currentHeight >= 50; // 高度限制50层
}

/**
 * 重置游戏状态（保留高分和设置）
 */
export function resetGameState(state: GameState): GameState {
  return {
    ...createNewGameState(state.difficulty),
    highScore: state.highScore,
    soundEnabled: state.soundEnabled,
    musicEnabled: state.musicEnabled,
    vibrationEnabled: state.vibrationEnabled
  };
}