import { GameState, GameStatus, DifficultyLevel, createNewGameState, updateScore, updateCombo, updateLives, updateHeight, updateGameTime, isGameOver, resetGameState } from '../data/GameState';
import { BlockManager, getBlockManager } from './BlockManager';
import { CartController, getCartController } from './CartController';
import { PhysicsEngine, getPhysicsEngine } from './PhysicsEngine';
import { BlockData, BlockType } from '../data/BlockData';

/**
 * 游戏控制器配置
 */
export interface GameControllerConfig {
  difficulty: DifficultyLevel;
  enableRotation: boolean;
  enableAcceleration: boolean;
  enableSound: boolean;
  enableVibration: boolean;
  blockSpawnInterval: number;
  initialLives: number;
  targetFrameRate: number;
}

/**
 * 游戏事件类型
 */
export enum GameEventType {
  GAME_START = 'game_start',
  GAME_PAUSE = 'game_pause',
  GAME_RESUME = 'game_resume',
  GAME_OVER = 'game_over',
  BLOCK_CAUGHT = 'block_caught',
  BLOCK_MISSED = 'block_missed',
  BLOCK_FROZEN = 'block_frozen',
  COMBO_UPDATED = 'combo_updated',
  SCORE_UPDATED = 'score_updated',
  LIFE_LOST = 'life_lost',
  HEIGHT_UPDATED = 'height_updated',
  ROTATION_ATTEMPTED = 'rotation_attempted',
  ACCELERATION_ATTEMPTED = 'acceleration_attempted'
}

/**
 * 游戏事件
 */
export interface GameEvent {
  type: GameEventType;
  data?: any;
  timestamp: number;
}

/**
 * 游戏控制器
 */
export class GameController {
  private gameState: GameState;
  private blockManager: BlockManager;
  private cartController: CartController;
  private physicsEngine: PhysicsEngine;
  private config: GameControllerConfig;
  private eventListeners: Map<GameEventType, Function[]> = new Map();
  private lastUpdateTime: number = 0;
  private isInitialized: boolean = false;
  private activeBlockId: string | null = null; // 当前活动的方块ID（用于旋转/加速）

  constructor(config?: Partial<GameControllerConfig>) {
    this.config = {
      difficulty: DifficultyLevel.NORMAL,
      enableRotation: true,
      enableAcceleration: true,
      enableSound: true,
      enableVibration: false,
      blockSpawnInterval: 1.5,
      initialLives: 5,
      targetFrameRate: 60,
      ...config
    };

    // 初始化游戏状态
    this.gameState = createNewGameState(this.config.difficulty);
    this.gameState.lives = this.config.initialLives;
    this.gameState.maxLives = this.config.initialLives;

    // 初始化管理器
    this.blockManager = getBlockManager({
      spawnInterval: this.config.blockSpawnInterval,
      rotationEnabled: this.config.enableRotation,
      accelerationEnabled: this.config.enableAcceleration
    });

    this.cartController = getCartController();
    this.physicsEngine = getPhysicsEngine();

    // 设置相互引用
    this.cartController.setGameState(this.gameState);
    this.physicsEngine.setGameState(this.gameState);

    this.isInitialized = true;
  }

  /**
   * 初始化游戏
   */
  initialize(): void {
    if (!this.isInitialized) {
      console.log('游戏控制器初始化...');
      this.resetGame();
      this.isInitialized = true;
    }
  }

  /**
   * 开始游戏
   */
  startGame(): void {
    if (this.gameState.status === GameStatus.PLAYING) {
      console.warn('游戏已经开始');
      return;
    }

    this.gameState.status = GameStatus.PLAYING;
    this.gameState.gameStartTime = Date.now();
    this.lastUpdateTime = Date.now();

    this.emitEvent(GameEventType.GAME_START, {
      difficulty: this.config.difficulty,
      timestamp: this.gameState.gameStartTime
    });

    console.log('游戏开始');
  }

  /**
   * 暂停游戏
   */
  pauseGame(): void {
    if (this.gameState.status !== GameStatus.PLAYING) {
      return;
    }

    this.gameState.status = GameStatus.PAUSED;
    this.emitEvent(GameEventType.GAME_PAUSE, {
      gameDuration: this.gameState.gameDuration
    });

    console.log('游戏暂停');
  }

  /**
   * 恢复游戏
   */
  resumeGame(): void {
    if (this.gameState.status !== GameStatus.PAUSED) {
      return;
    }

    this.gameState.status = GameStatus.PLAYING;
    this.lastUpdateTime = Date.now();

    this.emitEvent(GameEventType.GAME_RESUME, {
      gameDuration: this.gameState.gameDuration
    });

    console.log('游戏恢复');
  }

  /**
   * 重置游戏
   */
  resetGame(): void {
    this.gameState = resetGameState(this.gameState);
    this.gameState.lives = this.config.initialLives;
    this.gameState.maxLives = this.config.initialLives;

    this.blockManager.clearAllBlocks();
    this.cartController.reset();
    this.physicsEngine.reset();

    this.activeBlockId = null;
    this.lastUpdateTime = Date.now();

    console.log('游戏重置');
  }

  /**
   * 更新游戏
   */
  update(): void {
    if (this.gameState.status !== GameStatus.PLAYING) {
      return;
    }

    const currentTime = Date.now();
    const deltaTime = (currentTime - this.lastUpdateTime) / 1000; // 转换为秒
    this.lastUpdateTime = currentTime;

    // 限制帧率
    if (deltaTime > 1 / this.config.targetFrameRate) {
      // 帧率过低，跳过一些更新
      console.warn('帧率过低，跳过更新');
      return;
    }

    // 更新游戏时间
    this.gameState = updateGameTime(this.gameState);

    // 更新推车
    this.cartController.update(deltaTime);

    // 更新方块管理器
    this.blockManager.update(deltaTime, this.gameState);

    // 更新物理引擎
    this.physicsEngine.update(deltaTime);

    // 更新堆叠高度
    this.updateStackHeight();

    // 检查游戏结束条件
    this.checkGameOver();

    // 更新活动方块（用于旋转/加速）
    this.updateActiveBlock();
  }

  /**
   * 更新堆叠高度
   */
  private updateStackHeight(): void {
    const stackHeight = this.blockManager.getStackHeight();
    if (stackHeight !== this.gameState.currentHeight) {
      this.gameState = updateHeight(this.gameState, stackHeight);
      this.emitEvent(GameEventType.HEIGHT_UPDATED, {
        height: stackHeight,
        maxHeight: this.gameState.maxHeight
      });
    }
  }

  /**
   * 更新活动方块
   */
  private updateActiveBlock(): void {
    const activeBlocks = this.blockManager.getActiveBlocks();
    if (activeBlocks.length === 0) {
      this.activeBlockId = null;
      return;
    }

    // 选择最下方的活动方块作为当前活动方块
    const lowestBlock = activeBlocks.reduce((lowest, current) =>
      current.position.y > lowest.position.y ? current : lowest
    );

    this.activeBlockId = lowestBlock.id;
  }

  /**
   * 检查游戏结束条件
   */
  private checkGameOver(): void {
    if (isGameOver(this.gameState)) {
      this.gameOver();
      return;
    }

    // 检查堆叠高度是否过高
    if (this.gameState.currentHeight >= 50) {
      this.gameOver();
      return;
    }

    // 检查稳定性
    const stability = this.blockManager.checkStackStability();
    if (stability < 0.2) {
      console.log('堆叠不稳定，可能倒塌');
      // 这里可以触发倒塌效果
    }
  }

  /**
   * 游戏结束
   */
  private gameOver(): void {
    this.gameState.status = GameStatus.GAME_OVER;

    this.emitEvent(GameEventType.GAME_OVER, {
      score: this.gameState.score,
      highScore: this.gameState.highScore,
      maxHeight: this.gameState.maxHeight,
      blocksCaught: this.gameState.blocksCaught,
      gameDuration: this.gameState.gameDuration,
      maxCombo: this.gameState.maxCombo
    });

    console.log('游戏结束', {
      score: this.gameState.score,
      highScore: this.gameState.highScore
    });
  }

  /**
   * 尝试旋转当前活动方块
   */
  rotateCurrentBlock(): boolean {
    if (!this.config.enableRotation || !this.activeBlockId) {
      this.emitEvent(GameEventType.ROTATION_ATTEMPTED, {
        success: false,
        reason: 'rotation_disabled_or_no_active_block'
      });
      return false;
    }

    const success = this.blockManager.rotateBlock(this.activeBlockId);

    this.emitEvent(GameEventType.ROTATION_ATTEMPTED, {
      success,
      blockId: this.activeBlockId
    });

    if (success) {
      console.log('旋转方块:', this.activeBlockId);
    }

    return success;
  }

  /**
   * 尝试加速当前活动方块
   */
  accelerateCurrentBlock(): boolean {
    if (!this.config.enableAcceleration || !this.activeBlockId) {
      this.emitEvent(GameEventType.ACCELERATION_ATTEMPTED, {
        success: false,
        reason: 'acceleration_disabled_or_no_active_block'
      });
      return false;
    }

    const success = this.blockManager.accelerateBlock(this.activeBlockId);

    this.emitEvent(GameEventType.ACCELERATION_ATTEMPTED, {
      success,
      blockId: this.activeBlockId
    });

    if (success) {
      console.log('加速方块:', this.activeBlockId);
    }

    return success;
  }

  /**
   * 处理方块接住事件
   */
  onBlockCaught(block: BlockData): void {
    // 更新分数
    let points = 10; // 基础分

    // 连击加成
    if (this.gameState.comboCount > 0) {
      points += this.gameState.comboCount * 5;
    }

    // 高度加成
    points += Math.floor(this.gameState.currentHeight / 5) * 5;

    this.gameState = updateScore(this.gameState, points, this.gameState.comboCount > 0);

    // 更新连击
    this.gameState = updateCombo(this.gameState, true);

    // 更新接住方块计数
    this.gameState.blocksCaught++;

    this.emitEvent(GameEventType.BLOCK_CAUGHT, {
      blockId: block.id,
      blockType: block.type,
      points,
      combo: this.gameState.comboCount,
      totalScore: this.gameState.score
    });

    console.log(`接住方块: +${points}分, 连击: ${this.gameState.comboCount}`);
  }

  /**
   * 处理方块漏接事件
   */
  onBlockMissed(block: BlockData): void {
    // 扣除生命值
    this.gameState = updateLives(this.gameState, -1);

    // 重置连击
    this.gameState = updateCombo(this.gameState, false);

    // 更新漏接方块计数
    this.gameState.blocksMissed++;

    this.emitEvent(GameEventType.BLOCK_MISSED, {
      blockId: block.id,
      blockType: block.type,
      livesRemaining: this.gameState.lives
    });

    this.emitEvent(GameEventType.LIFE_LOST, {
      livesRemaining: this.gameState.lives,
      totalLives: this.gameState.maxLives
    });

    console.log(`漏接方块: 生命值 ${this.gameState.lives}/${this.gameState.maxLives}`);
  }

  /**
   * 处理方块冻结事件
   */
  onBlockFrozen(block: BlockData): void {
    this.emitEvent(GameEventType.BLOCK_FROZEN, {
      blockId: block.id,
      blockType: block.type,
      position: block.position
    });

    console.log(`方块冻结: ${block.id}`);
  }

  /**
   * 添加事件监听器
   */
  addEventListener(eventType: GameEventType, callback: Function): void {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, []);
    }
    this.eventListeners.get(eventType)!.push(callback);
  }

  /**
   * 移除事件监听器
   */
  removeEventListener(eventType: GameEventType, callback: Function): void {
    if (!this.eventListeners.has(eventType)) return;

    const callbacks = this.eventListeners.get(eventType)!;
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }

  /**
   * 触发事件
   */
  private emitEvent(eventType: GameEventType, data?: any): void {
    if (!this.eventListeners.has(eventType)) return;

    const event: GameEvent = {
      type: eventType,
      data,
      timestamp: Date.now()
    };

    const callbacks = this.eventListeners.get(eventType)!;
    for (const callback of callbacks) {
      try {
        callback(event);
      } catch (error) {
        console.error(`事件监听器错误 (${eventType}):`, error);
      }
    }
  }

  /**
   * 获取游戏状态
   */
  getGameState(): GameState {
    return { ...this.gameState };
  }

  /**
   * 获取游戏配置
   */
  getConfig(): GameControllerConfig {
    return { ...this.config };
  }

  /**
   * 更新游戏配置
   */
  updateConfig(newConfig: Partial<GameControllerConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // 更新方块管理器配置
    this.blockManager.updateConfig({
      spawnInterval: this.config.blockSpawnInterval,
      rotationEnabled: this.config.enableRotation,
      accelerationEnabled: this.config.enableAcceleration
    });

    // 更新游戏状态中的难度
    if (newConfig.difficulty && newConfig.difficulty !== this.gameState.difficulty) {
      this.gameState.difficulty = newConfig.difficulty;
    }
  }

  /**
   * 获取当前活动方块ID
   */
  getActiveBlockId(): string | null {
    return this.activeBlockId;
  }

  /**
   * 获取方块管理器
   */
  getBlockManager(): BlockManager {
    return this.blockManager;
  }

  /**
   * 获取推车控制器
   */
  getCartController(): CartController {
    return this.cartController;
  }

  /**
   * 获取物理引擎
   */
  getPhysicsEngine(): PhysicsEngine {
    return this.physicsEngine;
  }

  /**
   * 销毁游戏控制器
   */
  destroy(): void {
    this.eventListeners.clear();
    this.blockManager.clearAllBlocks();
    console.log('游戏控制器销毁');
  }
}

/**
 * 创建游戏控制器实例
 */
let gameController: GameController | null = null;

export function getGameController(config?: Partial<GameControllerConfig>): GameController {
  if (!gameController) {
    gameController = new GameController(config);
  }
  return gameController;
}