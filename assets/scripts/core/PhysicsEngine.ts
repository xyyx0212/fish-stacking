import { BlockData } from '../data/BlockData';
import { GameState } from '../data/GameState';

/**
 * 物理引擎配置
 */
export interface PhysicsConfig {
  gravity: number;          // 重力加速度 (像素/秒²)
  airResistance: number;    // 空气阻力系数
  friction: number;         // 摩擦力系数
  elasticity: number;       // 弹性系数 (0-1)
  timeScale: number;        // 时间缩放
  maxVelocity: number;      // 最大速度
  minVelocity: number;      // 最小速度（低于此值视为静止）
}

/**
 * 碰撞检测结果
 */
export interface CollisionResult {
  hasCollision: boolean;    // 是否发生碰撞
  normalX: number;          // 法线方向X
  normalY: number;          // 法线方向Y
  depth: number;            // 穿透深度
  positionX: number;        // 碰撞点X
  positionY: number;        // 碰撞点Y
}

/**
 * 物理引擎
 */
export class PhysicsEngine {
  private config: PhysicsConfig;
  private gameState: GameState | null = null;

  constructor(config?: Partial<PhysicsConfig>) {
    this.config = {
      gravity: 9.8 * 50,      // 转换为像素单位
      airResistance: 0.01,
      friction: 0.2,
      elasticity: 0.3,
      timeScale: 1.0,
      maxVelocity: 1000,
      minVelocity: 0.1,
      ...config
    };
  }

  /**
   * 更新物理引擎
   */
  update(deltaTime: number): void {
    // 时间缩放
    const scaledDeltaTime = deltaTime * this.config.timeScale;

    // 这里可以处理全局物理效果
    // 例如：全局风力、震动等
  }

  /**
   * 设置游戏状态引用
   */
  setGameState(gameState: GameState): void {
    this.gameState = gameState;
  }

  /**
   * 更新方块物理状态
   */
  updateBlockPhysics(block: BlockData, deltaTime: number): BlockData {
    if (block.isFrozen) {
      // 冻结的方块不受物理影响
      return block;
    }

    let newBlock = { ...block };

    // 应用重力
    newBlock = this.applyGravity(newBlock, deltaTime);

    // 应用空气阻力
    newBlock = this.applyAirResistance(newBlock, deltaTime);

    // 限制速度
    newBlock = this.limitVelocity(newBlock);

    return newBlock;
  }

  /**
   * 应用重力
   */
  private applyGravity(block: BlockData, deltaTime: number): BlockData {
    // 简单重力：只影响Y轴
    const velocityY = this.config.gravity * deltaTime;

    return {
      ...block,
      position: {
        x: block.position.x,
        y: block.position.y + velocityY
      }
    };
  }

  /**
   * 应用空气阻力
   */
  private applyAirResistance(block: BlockData, deltaTime: number): BlockData {
    // 简单空气阻力模型
    // 实际游戏中可能需要更复杂的物理
    return block;
  }

  /**
   * 限制速度
   */
  private limitVelocity(block: BlockData): BlockData {
    // 这里可以添加速度限制逻辑
    return block;
  }

  /**
   * 检测方块与推车的碰撞
   */
  checkBlockCartCollision(
    block: BlockData,
    cartX: number,
    cartY: number,
    cartWidth: number,
    cartHeight: number
  ): CollisionResult {
    const result: CollisionResult = {
      hasCollision: false,
      normalX: 0,
      normalY: 0,
      depth: 0,
      positionX: 0,
      positionY: 0
    };

    // 方块边界（简化：使用方块包围盒）
    const blockLeft = block.position.x;
    const blockRight = block.position.x + block.width * 30; // 假设每个格子30像素
    const blockTop = block.position.y;
    const blockBottom = block.position.y + block.height * 30;

    // 推车边界
    const cartLeft = cartX - cartWidth / 2;
    const cartRight = cartX + cartWidth / 2;
    const cartTop = cartY - cartHeight / 2;
    const cartBottom = cartY + cartHeight / 2;

    // AABB碰撞检测
    if (blockRight > cartLeft &&
        blockLeft < cartRight &&
        blockBottom > cartTop &&
        blockTop < cartBottom) {

      // 计算重叠区域
      const overlapLeft = blockRight - cartLeft;
      const overlapRight = cartRight - blockLeft;
      const overlapTop = blockBottom - cartTop;
      const overlapBottom = cartBottom - blockTop;

      // 找出最小重叠方向
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      result.hasCollision = true;
      result.depth = minOverlap;

      // 确定碰撞法线方向
      if (minOverlap === overlapLeft) {
        result.normalX = -1; // 从左方碰撞
        result.normalY = 0;
        result.positionX = cartLeft;
        result.positionY = (Math.max(blockTop, cartTop) + Math.min(blockBottom, cartBottom)) / 2;
      } else if (minOverlap === overlapRight) {
        result.normalX = 1; // 从右方碰撞
        result.normalY = 0;
        result.positionX = cartRight;
        result.positionY = (Math.max(blockTop, cartTop) + Math.min(blockBottom, cartBottom)) / 2;
      } else if (minOverlap === overlapTop) {
        result.normalX = 0;
        result.normalY = -1; // 从上方碰撞
        result.positionX = (Math.max(blockLeft, cartLeft) + Math.min(blockRight, cartRight)) / 2;
        result.positionY = cartTop;
      } else {
        result.normalX = 0;
        result.normalY = 1; // 从下方碰撞（推车接住方块）
        result.positionX = (Math.max(blockLeft, cartLeft) + Math.min(blockRight, cartRight)) / 2;
        result.positionY = cartBottom;
      }
    }

    return result;
  }

  /**
   * 检测方块与方块的碰撞
   */
  checkBlockBlockCollision(blockA: BlockData, blockB: BlockData): CollisionResult {
    const result: CollisionResult = {
      hasCollision: false,
      normalX: 0,
      normalY: 0,
      depth: 0,
      positionX: 0,
      positionY: 0
    };

    // 如果有一个方块未冻结，则不检测碰撞（简化处理）
    if (!blockA.isFrozen || !blockB.isFrozen) {
      return result;
    }

    // 方块边界
    const aLeft = blockA.position.x;
    const aRight = blockA.position.x + blockA.width * 30;
    const aTop = blockA.position.y;
    const aBottom = blockA.position.y + blockA.height * 30;

    const bLeft = blockB.position.x;
    const bRight = blockB.position.x + blockB.width * 30;
    const bTop = blockB.position.y;
    const bBottom = blockB.position.y + blockB.height * 30;

    // AABB碰撞检测
    if (aRight > bLeft &&
        aLeft < bRight &&
        aBottom > bTop &&
        aTop < bBottom) {

      // 计算重叠区域
      const overlapLeft = aRight - bLeft;
      const overlapRight = bRight - aLeft;
      const overlapTop = aBottom - bTop;
      const overlapBottom = bBottom - aTop;

      // 找出最小重叠方向
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      result.hasCollision = true;
      result.depth = minOverlap;

      // 确定碰撞法线方向
      if (minOverlap === overlapLeft) {
        result.normalX = -1;
        result.normalY = 0;
      } else if (minOverlap === overlapRight) {
        result.normalX = 1;
        result.normalY = 0;
      } else if (minOverlap === overlapTop) {
        result.normalX = 0;
        result.normalY = -1;
      } else {
        result.normalX = 0;
        result.normalY = 1;
      }

      // 计算碰撞点（中心点）
      result.positionX = (Math.max(aLeft, bLeft) + Math.min(aRight, bRight)) / 2;
      result.positionY = (Math.max(aTop, bTop) + Math.min(aBottom, bBottom)) / 2;
    }

    return result;
  }

  /**
   * 检测方块与边界的碰撞
   */
  checkBoundaryCollision(
    block: BlockData,
    left: number,
    right: number,
    top: number,
    bottom: number
  ): CollisionResult {
    const result: CollisionResult = {
      hasCollision: false,
      normalX: 0,
      normalY: 0,
      depth: 0,
      positionX: 0,
      positionY: 0
    };

    const blockLeft = block.position.x;
    const blockRight = block.position.x + block.width * 30;
    const blockTop = block.position.y;
    const blockBottom = block.position.y + block.height * 30;

    // 检测与各个边界的碰撞
    if (blockLeft < left) {
      result.hasCollision = true;
      result.normalX = 1; // 从左边碰撞，法线向右
      result.normalY = 0;
      result.depth = left - blockLeft;
      result.positionX = left;
      result.positionY = (blockTop + blockBottom) / 2;
    } else if (blockRight > right) {
      result.hasCollision = true;
      result.normalX = -1; // 从右边碰撞，法线向左
      result.normalY = 0;
      result.depth = blockRight - right;
      result.positionX = right;
      result.positionY = (blockTop + blockBottom) / 2;
    } else if (blockTop < top) {
      result.hasCollision = true;
      result.normalX = 0;
      result.normalY = 1; // 从上方碰撞，法线向下
      result.depth = top - blockTop;
      result.positionX = (blockLeft + blockRight) / 2;
      result.positionY = top;
    } else if (blockBottom > bottom) {
      result.hasCollision = true;
      result.normalX = 0;
      result.normalY = -1; // 从下方碰撞，法线向上
      result.depth = blockBottom - bottom;
      result.positionX = (blockLeft + blockRight) / 2;
      result.positionY = bottom;
    }

    return result;
  }

  /**
   * 处理碰撞响应
   */
  handleCollisionResponse(
    block: BlockData,
    collision: CollisionResult,
    isCartCollision: boolean = false
  ): BlockData {
    if (!collision.hasCollision || block.isFrozen) {
      return block;
    }

    let newBlock = { ...block };

    // 位置修正（避免穿透）
    newBlock.position.x += collision.normalX * collision.depth;
    newBlock.position.y += collision.normalY * collision.depth;

    // 如果是推车碰撞，触发冻结流程
    if (isCartCollision && collision.normalY === -1) {
      // 方块从上方落到推车上
      console.log('方块落在推车上，开始冻结流程');
      // 这里可以触发冻结计时器
    }

    return newBlock;
  }

  /**
   * 计算堆叠稳定性
   */
  calculateStackStability(blocks: BlockData[]): number {
    if (blocks.length === 0) return 1.0;

    const frozenBlocks = blocks.filter(block => block.isFrozen);
    if (frozenBlocks.length === 0) return 1.0;

    // 计算重心
    let totalWeight = 0;
    let weightedX = 0;
    let weightedY = 0;

    for (const block of frozenBlocks) {
      const blockWeight = block.weight;
      const blockCenterX = block.position.x + (block.width * 30) / 2;
      const blockCenterY = block.position.y + (block.height * 30) / 2;

      totalWeight += blockWeight;
      weightedX += blockCenterX * blockWeight;
      weightedY += blockCenterY * blockWeight;
    }

    const centerX = weightedX / totalWeight;
    const centerY = weightedY / totalWeight;

    // 计算支撑基础（底层方块）
    const bottomBlocks = frozenBlocks.filter(block => {
      // 找到位置最低的方块
      const blockBottom = block.position.y + block.height * 30;
      const maxBottom = Math.max(...frozenBlocks.map(b => b.position.y + b.height * 30));
      return blockBottom >= maxBottom - 5; // 容差5像素
    });

    if (bottomBlocks.length === 0) return 0;

    // 计算支撑多边形（简化：使用底层方块的外接矩形）
    let minX = Infinity;
    let maxX = -Infinity;

    for (const block of bottomBlocks) {
      const blockLeft = block.position.x;
      const blockRight = block.position.x + block.width * 30;
      minX = Math.min(minX, blockLeft);
      maxX = Math.max(maxX, blockRight);
    }

    // 检查重心是否在支撑范围内
    const supportWidth = maxX - minX;
    const centerOffset = Math.abs(centerX - (minX + maxX) / 2);

    // 稳定性计算：重心偏移越小越稳定
    const stability = Math.max(0, 1 - (centerOffset / (supportWidth / 2)));

    return stability;
  }

  /**
   * 检测堆叠倒塌
   */
  checkStackCollapse(blocks: BlockData[], stabilityThreshold: number = 0.3): BlockData[] {
    const stability = this.calculateStackStability(blocks);
    const unstableBlocks: BlockData[] = [];

    if (stability < stabilityThreshold) {
      // 稳定性不足，标记所有未冻结方块为不稳定
      unstableBlocks.push(...blocks.filter(block => !block.isFrozen));

      // 如果稳定性非常低，连冻结的方块也可能倒塌
      if (stability < 0.1) {
        // 找到高层的不稳定方块
        const sortedBlocks = [...blocks].sort((a, b) => b.position.y - a.position.y);
        const highBlocks = sortedBlocks.slice(0, Math.ceil(sortedBlocks.length * 0.3)); // 最高的30%
        unstableBlocks.push(...highBlocks);
      }
    }

    return unstableBlocks;
  }

  /**
   * 获取物理配置
   */
  getConfig(): PhysicsConfig {
    return { ...this.config };
  }

  /**
   * 更新物理配置
   */
  updateConfig(newConfig: Partial<PhysicsConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * 重置物理引擎
   */
  reset(): void {
    // 可以重置内部状态
  }
}

/**
 * 创建物理引擎实例
 */
let physicsEngine: PhysicsEngine | null = null;

export function getPhysicsEngine(config?: Partial<PhysicsConfig>): PhysicsEngine {
  if (!physicsEngine) {
    physicsEngine = new PhysicsEngine(config);
  }
  return physicsEngine;
}