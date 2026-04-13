/**
 * 用户数据接口（微信登录后获取）
 */
export interface UserData {
  // 微信用户信息
  openid: string;          // 用户唯一标识
  unionid?: string;        // 联合ID（可选）
  nickname: string;        // 用户昵称
  avatarUrl: string;       // 用户头像URL
  gender: number;          // 性别 0:未知 1:男 2:女
  country: string;         // 国家
  province: string;        // 省份
  city: string;           // 城市

  // 游戏数据
  totalGames: number;      // 总游戏次数
  totalWins: number;       // 总胜利次数
  totalScore: number;      // 总得分
  totalBlocksCaught: number; // 总接住方块数
  totalPlayTime: number;   // 总游戏时间（秒）

  // 成就数据
  achievements: Achievement[]; // 成就列表
  unlockedSkins: string[];     // 已解锁皮肤
  currentSkin: string;         // 当前使用皮肤

  // 设置数据
  settings: UserSettings;      // 用户设置

  // 时间戳
  createdAt: number;          // 账号创建时间
  lastLogin: number;          // 最后登录时间
  lastPlayed: number;         // 最后游戏时间

  // 社交数据
  friendCount: number;        // 好友数量
  shareCount: number;         // 分享次数
  inviteCount: number;        // 邀请好友数
}

/**
 * 用户设置接口
 */
export interface UserSettings {
  // 音效设置
  soundVolume: number;        // 音效音量 0-1
  musicVolume: number;        // 音乐音量 0-1
  soundEnabled: boolean;      // 音效开关
  musicEnabled: boolean;      // 音乐开关

  // 控制设置
  touchSensitivity: number;   // 触摸灵敏度 0.5-2.0
  useVirtualJoystick: boolean; // 使用虚拟摇杆
  vibrationEnabled: boolean;   // 震动反馈

  // 画面设置
  graphicsQuality: GraphicsQuality; // 画面质量
  frameRate: FrameRate;        // 帧率设置
  showFPS: boolean;           // 显示FPS

  // 游戏设置
  autoPause: boolean;         // 来电自动暂停
  notifications: boolean;     // 游戏通知
  language: string;           // 语言设置
}

/**
 * 画面质量枚举
 */
export enum GraphicsQuality {
  LOW = 'low',      // 低
  MEDIUM = 'medium', // 中
  HIGH = 'high',    // 高
  ULTRA = 'ultra'   // 超高
}

/**
 * 帧率设置枚举
 */
export enum FrameRate {
  FPS_30 = 30,
  FPS_60 = 60,
  FPS_120 = 120
}

/**
 * 成就接口
 */
export interface Achievement {
  id: string;                 // 成就ID
  name: string;               // 成就名称
  description: string;        // 成就描述
  icon: string;               // 成就图标
  progress: number;           // 当前进度
  target: number;             // 目标值
  unlocked: boolean;          // 是否已解锁
  unlockedAt?: number;        // 解锁时间
  reward?: AchievementReward; // 成就奖励
}

/**
 * 成就奖励接口
 */
export interface AchievementReward {
  type: RewardType;           // 奖励类型
  amount: number;             // 奖励数量
  itemId?: string;            // 物品ID（可选）
}

/**
 * 奖励类型枚举
 */
export enum RewardType {
  SCORE = 'score',        // 分数
  COIN = 'coin',          // 金币
  DIAMOND = 'diamond',    // 钻石
  SKIN = 'skin',          // 皮肤
  FRAME = 'frame',        // 头像框
  TITLE = 'title'         // 称号
}

/**
 * 游戏记录接口（单局游戏）
 */
export interface GameRecord {
  recordId: string;        // 记录ID
  userId: string;          // 用户ID
  score: number;           // 本局分数
  maxHeight: number;       // 最大高度
  blocksCaught: number;    // 接住方块数
  blocksMissed: number;    // 漏接方块数
  gameDuration: number;    // 游戏时长（秒）
  comboMax: number;        // 最大连击
  difficulty: string;      // 游戏难度
  deviceInfo: string;      // 设备信息
  timestamp: number;       // 游戏时间戳
  version: string;         // 游戏版本
}

/**
 * 排行榜条目接口
 */
export interface RankItem {
  rank: number;            // 排名
  userId: string;          // 用户ID
  nickname: string;        // 用户昵称
  avatarUrl: string;       // 用户头像
  score: number;           // 分数
  maxHeight: number;       // 最大高度
  blocksCaught: number;    // 接住方块数
  timestamp: number;       // 记录时间
  isSelf: boolean;         // 是否是自己
}

/**
 * 初始用户数据
 */
export const INITIAL_USER_DATA: UserData = {
  // 微信用户信息（默认值）
  openid: '',
  nickname: '微信用户',
  avatarUrl: '',
  gender: 0,
  country: '中国',
  province: '',
  city: '',

  // 游戏数据
  totalGames: 0,
  totalWins: 0,
  totalScore: 0,
  totalBlocksCaught: 0,
  totalPlayTime: 0,

  // 成就数据
  achievements: [],
  unlockedSkins: ['default'],
  currentSkin: 'default',

  // 设置数据
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.6,
    soundEnabled: true,
    musicEnabled: true,
    touchSensitivity: 1.0,
    useVirtualJoystick: false,
    vibrationEnabled: false,
    graphicsQuality: GraphicsQuality.MEDIUM,
    frameRate: FrameRate.FPS_60,
    showFPS: false,
    autoPause: true,
    notifications: true,
    language: 'zh_CN'
  },

  // 时间戳
  createdAt: Date.now(),
  lastLogin: Date.now(),
  lastPlayed: 0,

  // 社交数据
  friendCount: 0,
  shareCount: 0,
  inviteCount: 0
};

/**
 * 初始用户设置
 */
export const INITIAL_USER_SETTINGS: UserSettings = INITIAL_USER_DATA.settings;

/**
 * 创建新用户数据（微信登录后）
 */
export function createUserData(wechatUserInfo: any): UserData {
  return {
    ...INITIAL_USER_DATA,
    openid: wechatUserInfo.openid || '',
    nickname: wechatUserInfo.nickName || '微信用户',
    avatarUrl: wechatUserInfo.avatarUrl || '',
    gender: wechatUserInfo.gender || 0,
    country: wechatUserInfo.country || '中国',
    province: wechatUserInfo.province || '',
    city: wechatUserInfo.city || '',
    createdAt: Date.now(),
    lastLogin: Date.now()
  };
}

/**
 * 更新用户游戏数据
 */
export function updateUserGameData(
  userData: UserData,
  gameRecord: GameRecord
): UserData {
  return {
    ...userData,
    totalGames: userData.totalGames + 1,
    totalWins: gameRecord.score > 0 ? userData.totalWins + 1 : userData.totalWins,
    totalScore: userData.totalScore + gameRecord.score,
    totalBlocksCaught: userData.totalBlocksCaught + gameRecord.blocksCaught,
    totalPlayTime: userData.totalPlayTime + gameRecord.gameDuration,
    lastPlayed: gameRecord.timestamp
  };
}

/**
 * 检查并更新成就
 */
export function checkAchievements(
  userData: UserData,
  gameRecord: GameRecord
): { updatedUserData: UserData; unlockedAchievements: Achievement[] } {
  const unlocked: Achievement[] = [];
  const updatedAchievements = [...userData.achievements];

  // 示例成就检查
  // 1. 首次游戏成就
  if (userData.totalGames === 0) {
    const achievement: Achievement = {
      id: 'first_game',
      name: '初次体验',
      description: '完成第一局游戏',
      icon: 'achievement_first',
      progress: 1,
      target: 1,
      unlocked: true,
      unlockedAt: Date.now(),
      reward: { type: RewardType.COIN, amount: 100 }
    };
    updatedAchievements.push(achievement);
    unlocked.push(achievement);
  }

  // 2. 高分成就
  if (gameRecord.score >= 1000) {
    const existing = updatedAchievements.find(a => a.id === 'score_1000');
    if (!existing || !existing.unlocked) {
      const achievement: Achievement = {
        id: 'score_1000',
        name: '千分达人',
        description: '单局得分达到1000分',
        icon: 'achievement_score',
        progress: gameRecord.score,
        target: 1000,
        unlocked: true,
        unlockedAt: Date.now(),
        reward: { type: RewardType.COIN, amount: 500 }
      };
      updatedAchievements.push(achievement);
      unlocked.push(achievement);
    }
  }

  // 3. 高度成就
  if (gameRecord.maxHeight >= 20) {
    const existing = updatedAchievements.find(a => a.id === 'height_20');
    if (!existing || !existing.unlocked) {
      const achievement: Achievement = {
        id: 'height_20',
        name: '高层建筑',
        description: '堆叠高度达到20层',
        icon: 'achievement_height',
        progress: gameRecord.maxHeight,
        target: 20,
        unlocked: true,
        unlockedAt: Date.now(),
        reward: { type: RewardType.SKIN, amount: 1, itemId: 'skin_builder' }
      };
      updatedAchievements.push(achievement);
      unlocked.push(achievement);
    }
  }

  const updatedUserData = {
    ...userData,
    achievements: updatedAchievements
  };

  // 如果解锁了皮肤成就，添加到已解锁皮肤列表
  const skinRewards = unlocked.filter(a => a.reward?.type === RewardType.SKIN);
  if (skinRewards.length > 0) {
    const newSkins = skinRewards.map(a => a.reward!.itemId!).filter(Boolean);
    updatedUserData.unlockedSkins = [...new Set([...updatedUserData.unlockedSkins, ...newSkins])];
  }

  return { updatedUserData, unlockedAchievements: unlocked };
}

/**
 * 更新用户设置
 */
export function updateUserSettings(
  userData: UserData,
  newSettings: Partial<UserSettings>
): UserData {
  return {
    ...userData,
    settings: {
      ...userData.settings,
      ...newSettings
    }
  };
}