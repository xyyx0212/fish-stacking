import { GameState, updateScore, updateCombo } from '../data/GameState';
import { BlockData, BlockType } from '../data/BlockData';

/**
 * 积分规则配置
 */
export interface ScoreRules {
  baseCatchScore: number;           // 基础接住分数
  comboBonusPerBlock: number;       // 每连击额外分数
  heightBonusPerLevel: number;      // 每层高度额外分数
  levelClearBonus: number;          // 层消除奖励
  stabilityBonus: number;           // 稳定结构奖励
  quickCatchBonus: number;          // 快速接住奖励
  specialBlockBonus: Record<BlockType, number>; // 特殊方块奖励
  maxComboMultiplier: number;       // 最大连击倍数
  comboResetOnMiss: boolean;        // 漏接是否重置连击
}

/**
 * 积分管理器
 */
export class ScoreManager {
  private rules: ScoreRules;
  private gameState: GameState | null = null;
  private lastCatchTime: number = 0;
  private quickCatchThreshold: number = 0.5; // 快速接住时间阈值（秒）

  constructor(rules?: Partial<ScoreRules>) {
    this.rules = {
      baseCatchScore: 10,
      comboBonusPerBlock: 5,
      heightBonusPerLevel: 5,
      levelClearBonus: 200,
      stabilityBonus: 100,
      quickCatchBonus: 20,
      specialBlockBonus: {
        [BlockType.I]: 0,
        [BlockType.J]: 0,
        [BlockType.L]: 0,
        [BlockType.O]: 0,
        [BlockType.S]: 0,
        [BlockType.T]: 0,
        [BlockType.Z]: 0,
        [BlockType.DOT]: 50  // 点状方块额外奖励
      },
      maxComboMultiplier: 3.0,
      comboResetOnMiss: true,
      ...rules
    };
  }

  /**
   * 设置游戏状态引用
   */
  setGameState(gameState: GameState): void {
    this.gameState = gameState;
    this.lastCatchTime = Date.now();
  }

  /**
   * 计算接住方块的得分
   */
  calculateCatchScore(block: BlockData, currentHeight: number, isQuickCatch: boolean = false): number {
    let totalScore = this.rules.baseCatchScore;

    // 方块类型奖励
    const typeBonus = this.rules.specialBlockBonus[block.type] || 0;
    totalScore += typeBonus;

    // 高度奖励
    const heightBonus = Math.floor(currentHeight / 5) * this.rules.heightBonusPerLevel;
    totalScore += heightBonus;

    // 快速接住奖励
    if (isQuickCatch) {
      totalScore += this.rules.quickCatchBonus;
    }

    // 连击加成（在applyScore中处理）
    // 稳定奖励（需要额外检查）

    return totalScore;
  }

  /**
   * 应用得分到游戏状态
   */
  applyScore(points: number, isCombo: boolean = false): GameState | null {
    if (!this.gameState) {
      console.error('ScoreManager: GameState not set');
      return null;
    }

    // 更新分数
    let newState = updateScore(this.gameState, points, isCombo);

    // 更新连击
    newState = updateCombo(newState, true);

    // 更新最后接住时间
    this.lastCatchTime = Date.now();

    this.gameState = newState;
    return newState;
  }

  /**
   * 处理方块接住
   */
  onBlockCaught(block: BlockData, currentHeight: number): number {
    if (!this.gameState) return 0;

    // 检查是否快速接住
    const currentTime = Date.now();
    const timeSinceLastCatch = (currentTime - this.lastCatchTime) / 1000;
    const isQuickCatch = timeSinceLastCatch < this.quickCatchThreshold;

    // 计算得分
    const baseScore = this.calculateCatchScore(block, currentHeight, isQuickCatch);

    // 应用连击倍数
    const comboMultiplier = Math.min(this.gameState.comboMultiplier, this.rules.maxComboMultiplier);
    const finalScore = Math.floor(baseScore * comboMultiplier);

    // 应用得分
    const newState = this.applyScore(finalScore, true);
    if (newState) {
      this.gameState = newState;
    }

    return finalScore;
  }

  /**
   * 处理方块漏接
   */
  onBlockMissed(): void {
    if (!this.gameState) return;

    if (this.rules.comboResetOnMiss) {
      // 重置连击
      this.gameState = updateCombo(this.gameState, false);
    }

    this.lastCatchTime = Date.now();
  }

  /**
   * 处理层消除
   */
  onLevelClear(levelsCleared: number): number {
    if (!this.gameState) return 0;

    const bonus = levelsCleared * this.rules.levelClearBonus;

    const newState = this.applyScore(bonus, false);
    if (newState) {
      this.gameState = newState;
    }

    return bonus;
  }

  /**
   * 处理稳定结构奖励
   */
  onStabilityBonus(stableTime: number): number {
    if (!this.gameState) return 0;

    // 每10秒稳定奖励
    const bonusIntervals = Math.floor(stableTime / 10);
    const bonus = bonusIntervals * this.rules.stabilityBonus;

    if (bonus > 0) {
      const newState = this.applyScore(bonus, false);
      if (newState) {
        this.gameState = newState;
      }
    }

    return bonus;
  }

  /**
   * 获取当前连击倍数
   */
  getCurrentComboMultiplier(): number {
    if (!this.gameState) return 1.0;
    return Math.min(this.gameState.comboMultiplier, this.rules.maxComboMultiplier);
  }

  /**
   * 获取当前连击数
   */
  getCurrentComboCount(): number {
    if (!this.gameState) return 0;
    return this.gameState.comboCount;
  }

  /**
   * 重置连击
   */
  resetCombo(): void {
    if (!this.gameState) return;
    this.gameState = updateCombo(this.gameState, false);
  }

  /**
   * 获取积分规则
   */
  getRules(): ScoreRules {
    return { ...this.rules };
  }

  /**
   * 更新积分规则
   */
  updateRules(newRules: Partial<ScoreRules>): void {
    this.rules = { ...this.rules, ...newRules };
  }

  /**
   * 获取当前分数
   */
  getCurrentScore(): number {
    if (!this.gameState) return 0;
    return this.gameState.score;
  }

  /**
   * 获取最高分数
   */
  getHighScore(): number {
    if (!this.gameState) return 0;
    return this.gameState.highScore;
  }

  /**
   * 格式化分数显示
   */
  formatScore(score: number): string {
    if (score >= 1000000) {
      return (score / 1000000).toFixed(1) + 'M';
    }
    if (score >= 1000) {
      return (score / 1000).toFixed(1) + 'K';
    }
    return score.toString();
  }

  /**
   * 获取得分统计
   */
  getScoreStats(): {
    totalScore: number;
    highScore: number;
    currentCombo: number;
    maxCombo: number;
    blocksCaught: number;
    averageScorePerBlock: number;
  } {
    if (!this.gameState) {
      return {
        totalScore: 0,
        highScore: 0,
        currentCombo: 0,
        maxCombo: 0,
        blocksCaught: 0,
        averageScorePerBlock: 0
      };
    }

    const avgScore = this.gameState.blocksCaught > 0
      ? Math.round(this.gameState.score / this.gameState.blocksCaught)
      : 0;

    return {
      totalScore: this.gameState.score,
      highScore: this.gameState.highScore,
      currentCombo: this.gameState.comboCount,
      maxCombo: this.gameState.maxCombo,
      blocksCaught: this.gameState.blocksCaught,
      averageScorePerBlock: avgScore
    };
  }

  /**
   * 重置积分管理器
   */
  reset(): void {
    this.lastCatchTime = Date.now();
    if (this.gameState) {
      this.gameState.comboCount = 0;
      this.gameState.comboMultiplier = 1.0;
    }
  }
}

/**
 * 创建积分管理器实例
 */
let scoreManager: ScoreManager | null = null;

export function getScoreManager(rules?: Partial<ScoreRules>): ScoreManager {
  if (!scoreManager) {
    scoreManager = new ScoreManager(rules);
  }
  return scoreManager;
}