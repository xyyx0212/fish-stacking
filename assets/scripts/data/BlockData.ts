/**
 * 方块类型枚举
 */
export enum BlockType {
  I = 1,  // 长条
  J = 2,  // 左折
  L = 3,  // 右折
  O = 4,  // 方块
  S = 5,  // 左闪电
  T = 6,  // T字
  Z = 7,  // 右闪电
  DOT = 8 // 点状
}

/**
 * 方块颜色映射
 */
export const BLOCK_COLORS: Record<BlockType, string> = {
  [BlockType.I]: "#00ffff", // 浅蓝色
  [BlockType.J]: "#0000ff", // 深蓝色
  [BlockType.L]: "#ff8800", // 橙色
  [BlockType.O]: "#ffff00", // 黄色
  [BlockType.S]: "#00ff00", // 绿色
  [BlockType.T]: "#9900ff", // 紫色
  [BlockType.Z]: "#ff0000", // 红色
  [BlockType.DOT]: "#ffcc00" // 金黄色
};

/**
 * 方块重量映射（影响物理）
 */
export const BLOCK_WEIGHTS: Record<BlockType, number> = {
  [BlockType.I]: 1.0,
  [BlockType.J]: 1.2,
  [BlockType.L]: 1.2,
  [BlockType.O]: 1.5,
  [BlockType.S]: 1.1,
  [BlockType.T]: 1.3,
  [BlockType.Z]: 1.1,
  [BlockType.DOT]: 0.8
};

/**
 * 方块形状定义（4x4矩阵）
 */
export const BLOCK_SHAPES: Record<BlockType, number[][]> = {
  [BlockType.I]: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  [BlockType.J]: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  [BlockType.L]: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ],
  [BlockType.O]: [
    [1, 1],
    [1, 1]
  ],
  [BlockType.S]: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  [BlockType.T]: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  [BlockType.Z]: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  [BlockType.DOT]: [
    [1]
  ]
};

/**
 * 方块数据接口
 */
export interface BlockData {
  id: string;                // 方块唯一ID
  type: BlockType;           // 方块类型
  position: { x: number; y: number }; // 位置（像素坐标）
  rotation: number;          // 旋转角度（0, 90, 180, 270）
  cells: number[][];         // 当前形状矩阵
  isFrozen: boolean;         // 是否已冻结
  freezeTimer: number;       // 冻结计时器（秒）
  weight: number;            // 重量
  color: string;             // 颜色
  width: number;             // 宽度（格数）
  height: number;            // 高度（格数）
}

/**
 * 创建新方块
 */
export function createBlock(type: BlockType, x: number, y: number): BlockData {
  const cells = BLOCK_SHAPES[type];
  const height = cells.length;
  const width = cells[0].length;

  return {
    id: `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type,
    position: { x, y },
    rotation: 0,
    cells: JSON.parse(JSON.stringify(cells)), // 深拷贝
    isFrozen: false,
    freezeTimer: type === BlockType.DOT ? 0 : 6, // 点状方块立即冻结
    weight: BLOCK_WEIGHTS[type],
    color: BLOCK_COLORS[type],
    width,
    height
  };
}

/**
 * 旋转方块
 */
export function rotateBlock(block: BlockData): BlockData {
  if (block.type === BlockType.O || block.type === BlockType.DOT) {
    // O型和点状方块不旋转
    return block;
  }

  const newRotation = (block.rotation + 90) % 360;
  const oldCells = block.cells;
  const rows = oldCells.length;
  const cols = oldCells[0].length;

  // 创建新的旋转矩阵
  const newCells: number[][] = [];
  for (let i = 0; i < cols; i++) {
    newCells[i] = [];
    for (let j = 0; j < rows; j++) {
      newCells[i][j] = oldCells[rows - 1 - j][i];
    }
  }

  return {
    ...block,
    rotation: newRotation,
    cells: newCells,
    width: newCells[0].length,
    height: newCells.length
  };
}

/**
 * 更新冻结计时器
 */
export function updateFreezeTimer(block: BlockData, deltaTime: number): BlockData {
  if (block.isFrozen || block.type === BlockType.DOT) {
    return block;
  }

  const newFreezeTimer = Math.max(0, block.freezeTimer - deltaTime);
  const newIsFrozen = newFreezeTimer === 0;

  return {
    ...block,
    freezeTimer: newFreezeTimer,
    isFrozen: newIsFrozen
  };
}

/**
 * 检查方块是否稳定（用于堆叠检测）
 */
export function isBlockStable(block: BlockData, stackHeight: number): boolean {
  if (block.isFrozen) {
    return true;
  }

  // 根据堆叠高度和方块类型计算稳定性
  const stabilityFactor = block.weight * (1 - stackHeight * 0.05);
  return stabilityFactor > 0.5;
}