import { GameRecord as IGameRecord } from './UserData';

/**
 * 游戏记录管理器
 */
export class GameRecordManager {
  private records: IGameRecord[] = [];
  private readonly storageKey = 'fish_stacking_game_records';
  private readonly maxLocalRecords = 100; // 本地最大保存记录数

  constructor() {
    this.loadRecords();
  }

  /**
   * 创建新的游戏记录
   */
  createRecord(data: {
    userId: string;
    score: number;
    maxHeight: number;
    blocksCaught: number;
    blocksMissed: number;
    gameDuration: number;
    comboMax: number;
    difficulty: string;
    deviceInfo: string;
    version: string;
  }): IGameRecord {
    const record: IGameRecord = {
      recordId: this.generateRecordId(),
      userId: data.userId,
      score: data.score,
      maxHeight: data.maxHeight,
      blocksCaught: data.blocksCaught,
      blocksMissed: data.blocksMissed,
      gameDuration: data.gameDuration,
      comboMax: data.comboMax,
      difficulty: data.difficulty,
      deviceInfo: data.deviceInfo,
      timestamp: Date.now(),
      version: data.version
    };

    this.addRecord(record);
    return record;
  }

  /**
   * 添加记录到列表
   */
  addRecord(record: IGameRecord): void {
    this.records.unshift(record); // 最新记录放在最前面

    // 限制记录数量
    if (this.records.length > this.maxLocalRecords) {
      this.records = this.records.slice(0, this.maxLocalRecords);
    }

    this.saveRecords();
  }

  /**
   * 获取用户的所有记录
   */
  getUserRecords(userId: string, limit?: number): IGameRecord[] {
    const userRecords = this.records.filter(record => record.userId === userId);
    return limit ? userRecords.slice(0, limit) : userRecords;
  }

  /**
   * 获取用户最高分记录
   */
  getUserHighScore(userId: string): IGameRecord | null {
    const userRecords = this.getUserRecords(userId);
    if (userRecords.length === 0) return null;

    return userRecords.reduce((highest, current) =>
      current.score > highest.score ? current : highest
    );
  }

  /**
   * 获取最近记录
   */
  getRecentRecords(limit: number = 10): IGameRecord[] {
    return this.records.slice(0, limit);
  }

  /**
   * 获取今日记录
   */
  getTodayRecords(): IGameRecord[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();

    return this.records.filter(record => record.timestamp >= todayTimestamp);
  }

  /**
   * 获取本周记录
   */
  getWeekRecords(): IGameRecord[] {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=周日, 1=周一, ...
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // 调整到周一
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    const mondayTimestamp = monday.getTime();

    return this.records.filter(record => record.timestamp >= mondayTimestamp);
  }

  /**
   * 根据分数筛选记录
   */
  getRecordsByScore(minScore: number, maxScore?: number): IGameRecord[] {
    return this.records.filter(record => {
      if (maxScore !== undefined) {
        return record.score >= minScore && record.score <= maxScore;
      }
      return record.score >= minScore;
    });
  }

  /**
   * 根据高度筛选记录
   */
  getRecordsByHeight(minHeight: number, maxHeight?: number): IGameRecord[] {
    return this.records.filter(record => {
      if (maxHeight !== undefined) {
        return record.maxHeight >= minHeight && record.maxHeight <= maxHeight;
      }
      return record.maxHeight >= minHeight;
    });
  }

  /**
   * 统计用户游戏数据
   */
  getUserStats(userId: string): {
    totalGames: number;
    totalScore: number;
    averageScore: number;
    highestScore: number;
    totalBlocksCaught: number;
    totalPlayTime: number;
    winRate: number;
  } {
    const userRecords = this.getUserRecords(userId);

    if (userRecords.length === 0) {
      return {
        totalGames: 0,
        totalScore: 0,
        averageScore: 0,
        highestScore: 0,
        totalBlocksCaught: 0,
        totalPlayTime: 0,
        winRate: 0
      };
    }

    const totalScore = userRecords.reduce((sum, record) => sum + record.score, 0);
    const highestScore = Math.max(...userRecords.map(r => r.score));
    const totalBlocksCaught = userRecords.reduce((sum, record) => sum + record.blocksCaught, 0);
    const totalPlayTime = userRecords.reduce((sum, record) => sum + record.gameDuration, 0);
    const winRate = userRecords.filter(r => r.score > 0).length / userRecords.length;

    return {
      totalGames: userRecords.length,
      totalScore,
      averageScore: Math.round(totalScore / userRecords.length),
      highestScore,
      totalBlocksCaught,
      totalPlayTime,
      winRate
    };
  }

  /**
   * 清除所有记录
   */
  clearAllRecords(): void {
    this.records = [];
    this.saveRecords();
  }

  /**
   * 清除指定用户的记录
   */
  clearUserRecords(userId: string): void {
    this.records = this.records.filter(record => record.userId !== userId);
    this.saveRecords();
  }

  /**
   * 导出所有记录（用于备份）
   */
  exportRecords(): string {
    return JSON.stringify(this.records, null, 2);
  }

  /**
   * 导入记录（从备份恢复）
   */
  importRecords(jsonString: string): boolean {
    try {
      const importedRecords = JSON.parse(jsonString);

      // 验证记录格式
      if (!Array.isArray(importedRecords)) {
        throw new Error('Invalid records format');
      }

      // 验证每条记录的基本字段
      for (const record of importedRecords) {
        if (!record.recordId || !record.userId || typeof record.score !== 'number') {
          throw new Error('Invalid record format');
        }
      }

      this.records = importedRecords;
      this.saveRecords();
      return true;
    } catch (error) {
      console.error('Failed to import records:', error);
      return false;
    }
  }

  /**
   * 生成记录ID
   */
  private generateRecordId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9);
    return `record_${timestamp}_${random}`;
  }

  /**
   * 加载记录
   */
  private loadRecords(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = localStorage.getItem(this.storageKey);
        if (saved) {
          this.records = JSON.parse(saved);
        }
      }
    } catch (error) {
      console.error('Failed to load game records:', error);
      this.records = [];
    }
  }

  /**
   * 保存记录
   */
  private saveRecords(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(this.storageKey, JSON.stringify(this.records));
      }
    } catch (error) {
      console.error('Failed to save game records:', error);
    }
  }
}

/**
 * 创建游戏记录管理器实例
 */
let gameRecordManager: GameRecordManager | null = null;

export function getGameRecordManager(): GameRecordManager {
  if (!gameRecordManager) {
    gameRecordManager = new GameRecordManager();
  }
  return gameRecordManager;
}

/**
 * 工具函数：格式化游戏时长
 */
export function formatGameDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

/**
 * 工具函数：格式化分数
 */
export function formatScore(score: number): string {
  if (score >= 1000000) {
    return (score / 1000000).toFixed(1) + 'M';
  }
  if (score >= 1000) {
    return (score / 1000).toFixed(1) + 'K';
  }
  return score.toString();
}

/**
 * 工具函数：计算记录年龄（用于显示）
 */
export function getRecordAge(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const diffSeconds = Math.floor(diff / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return `${diffDays}天前`;
  }
  if (diffHours > 0) {
    return `${diffHours}小时前`;
  }
  if (diffMinutes > 0) {
    return `${diffMinutes}分钟前`;
  }
  return '刚刚';
}