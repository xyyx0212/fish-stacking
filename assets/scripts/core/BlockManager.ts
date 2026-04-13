import { BlockData, BlockType, createBlock, rotateBlock, updateFreezeTimer, BLOCK_SHAPES, BLOCK_COLORS, BLOCK_WEIGHTS } from '../data/BlockData';
import { GameState } from '../data/GameState';

/**
 * 方块生成配置
 */
export interface BlockSpawnConfig {
  spawnInterval: number;      // 生成间隔（秒）
  spawnPosition: { x: number; y: number }; // 生成位置
  spawnAreaWidth: number;     // 生成区域宽度
  initialVelocity: { x: number; y: number }; // 初始速度
  rotationEnabled: boolean;   // 是否允许旋转
  accelerationEnabled: boolean; // 是否允许加速
}

/**
 * 方块管理器
 */
export class BlockManager {
  private blocks: BlockData[] = [];
  private spawnTimer: number = 0;
  private config: BlockSpawnConfig;

  constructor(config?: Partial<BlockSpawnConfig>) {
    this.config = {
      spawnInterval: 1.5,
      spawnPosition: { x: 0, y: 0 },
      spawnAreaWidth: 400,
      initialVelocity: { x: 0, y: 100 },
      rotationEnabled: true,
      accelerationEnabled: true,
      ...config
    };

    // 调整生成位置到屏幕顶部中央
    this.config.spawnPosition = {
      x: this.config.spawnAreaWidth / 2,
      y: 0
    };
  }

  /**
   * 更新方块管理器
   */
  update(deltaTime: number, gameState: GameState): void {
    // 更新生成计时器
    this.spawnTimer += deltaTime;
    if (this.spawnTimer >= this.config.spawnInterval) {
      this.spawnBlock();
      this.spawnTimer = 0;
    }

    // 更新所有方块
    this.updateBlocks(deltaTime, gameState);

    // 移除超出屏幕的方块
    this.removeOutOfBoundsBlocks();
  }

  /**
   * 生成新方块
   */
  spawnBlock(): BlockData {
    // 随机选择方块类型
    const blockType = this.getRandomBlockType();

    // 计算生成位置（在生成区域内随机水平位置）
    const spawnX = Math.random() * this.config.spawnAreaWidth;

    // 创建新方块
    const block = createBlock(
      blockType,
      spawnX,
      this.config.spawnPosition.y
    );

    // 添加到方块列表
    this.blocks.push(block);

    console.log(`生成新方块: ${BlockType[blockType]}`, block);
    return block;
  }

  /**
   * 更新所有方块状态
   */
  private updateBlocks(deltaTime: number, gameState: GameState): void {
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const block = this.blocks[i];

      // 更新方块位置（下落）
      if (!block.isFrozen) {
        block.position.y += this.config.initialVelocity.y * deltaTime;
      }

      // 更新冻结计时器
      const updatedBlock = updateFreezeTimer(block, deltaTime);
      this.blocks[i] = updatedBlock;

      // 检查方块是否接触推车
      this.checkCartCollision(updatedBlock, gameState);

      // 检查方块是否接触其他方块
      this.checkBlockCollision(updatedBlock, i);
    }
  }

  /**
   * 检查方块与推车的碰撞
   */
  private checkCartCollision(block: BlockData, gameState: GameState): boolean {
    if (block.isFrozen) return false;

    const blockBottom = block.position.y + block.height * 30; // 假设每个格子30像素
    const cartTop = 100; // 推车顶部Y坐标（假设）
    const cartLeft = gameState.cartPosition;
    const cartRight = cartLeft + gameState.cartWidth;

    const blockLeft = block.position.x;
    const blockRight = block.position.x + block.width * 30;

    // 检查碰撞
    if (blockBottom >= cartTop &&
        blockLeft < cartRight &&
        blockRight > cartLeft) {
      console.log('方块接触推车');
      // 触发接住方块事件
      this.onBlockCaught(block);
      return true;
    }

    return false;
  }

  /**
   * 检查方块与其他方块的碰撞
   */
  private checkBlockCollision(block: BlockData, blockIndex: number): boolean {
    if (block.isFrozen) return false;

    for (let i = 0; i < this.blocks.length; i++) {
      if (i === blockIndex) continue;

      const otherBlock = this.blocks[i];
      if (!otherBlock.isFrozen) continue;

      // 简单的AABB碰撞检测
      const blockBottom = block.position.y + block.height * 30;
      const otherTop = otherBlock.position.y;

      const blockLeft = block.position.x;
      const blockRight = block.position.x + block.width * 30;
      const otherLeft = otherBlock.position.x;
      const otherRight = otherBlock.position.x + otherBlock.width * 30;

      if (blockBottom >= otherTop &&
          blockLeft < otherRight &&
          blockRight > otherLeft) {
        console.log('方块接触其他方块');
        // 触发堆叠事件
        this.onBlockStacked(block);
        return true;
      }
    }

    return false;
  }

  /**
   * 移除超出屏幕的方块
   */
  private removeOutOfBoundsBlocks(): void {
    const screenHeight = 1280; // 屏幕高度

    this.blocks = this.blocks.filter(block => {
      const isOutOfBounds = block.position.y > screenHeight + 100;

      if (isOutOfBounds && !block.isFrozen) {
        console.log('方块超出屏幕');
        this.onBlockMissed(block);
        return false;
      }

      return true;
    });
  }

  /**
   * 接住方块事件
   */
  private onBlockCaught(block: BlockData): void {
    // 这里可以触发音效、得分等
    console.log('接住方块:', block.id);
  }

  /**
   * 方块堆叠事件
   */
  private onBlockStacked(block: BlockData): void {
    // 方块堆叠到其他方块上
    console.log('方块堆叠:', block.id);
  }

  /**
   * 漏接方块事件
   */
  private onBlockMissed(block: BlockData): void {
    // 方块漏接，扣生命值
    console.log('漏接方块:', block.id);
  }

  /**
   * 旋转指定方块
   */
  rotateBlock(blockId: string): boolean {
    if (!this.config.rotationEnabled) return false;

    const index = this.blocks.findIndex(b => b.id === blockId);
    if (index === -1) return false;

    const block = this.blocks[index];

    // 检查旋转后是否会与其他方块或边界重叠
    if (this.canRotate(block)) {
      this.blocks[index] = rotateBlock(block);
      return true;
    }

    return false;
  }

  /**
   * 检查方块是否可以旋转
   */
  private canRotate(block: BlockData): boolean {
    if (block.type === BlockType.O || block.type === BlockType.DOT) {
      return false;
    }

    // 这里可以添加更复杂的碰撞检测
    // 暂时返回true
    return true;
  }

  /**
   * 加速指定方块下落
   */
  accelerateBlock(blockId: string): boolean {
    if (!this.config.accelerationEnabled) return false;

    const index = this.blocks.findIndex(b => b.id === blockId);
    if (index === -1) return false;

    // 加速逻辑可以在update中处理
    // 这里可以标记方块为加速状态
    console.log('加速方块:', blockId);
    return true;
  }

  /**
   * 获取所有方块
   */
  getAllBlocks(): BlockData[] {
    return [...this.blocks];
  }

  /**
   * 获取未冻结的方块
   */
  getActiveBlocks(): BlockData[] {
    return this.blocks.filter(block => !block.isFrozen);
  }

  /**
   * 获取已冻结的方块
   */
  getFrozenBlocks(): BlockData[] {
    return this.blocks.filter(block => block.isFrozen);
  }

  /**
   * 获取指定类型的方块数量
   */
  getBlockCountByType(blockType: BlockType): number {
    return this.blocks.filter(block => block.type === blockType).length;
  }

  /**
   * 获取当前堆叠高度
   */
  getStackHeight(): number {
    if (this.blocks.length === 0) return 0;

    const frozenBlocks = this.getFrozenBlocks();
    if (frozenBlocks.length === 0) return 0;

    const maxY = Math.max(...frozenBlocks.map(block => block.position.y));
    const minY = Math.min(...frozenBlocks.map(block => block.position.y));

    // 将Y坐标转换为层数（每层高度假设为30像素）
    return Math.floor((maxY - minY) / 30) + 1;
  }

  /**
   * 清除所有方块
   */
  clearAllBlocks(): void {
    this.blocks = [];
  }

  /**
   * 随机生成方块类型
   */
  private getRandomBlockType(): BlockType {
    // 标准俄罗斯方块7种类型 + 点状方块
    const types = [
      BlockType.I, BlockType.J, BlockType.L, BlockType.O,
      BlockType.S, BlockType.T, BlockType.Z, BlockType.DOT
    ];

    // 可以调整概率分布
    const randomIndex = Math.floor(Math.random() * types.length);
    return types[randomIndex];
  }

  /**
   * 获取下一个预览方块类型
   */
  getNextBlockType(): BlockType {
    return this.getRandomBlockType();
  }

  /**
   * 检查堆叠稳定性
   */
  checkStackStability(): number {
    const frozenBlocks = this.getFrozenBlocks();
    if (frozenBlocks.length === 0) return 1.0;

    // 简单稳定性计算
    // 实际游戏中需要更复杂的物理计算
    const totalWeight = frozenBlocks.reduce((sum, block) => sum + block.weight, 0);
    const averageWeight = totalWeight / frozenBlocks.length;
    const height = this.getStackHeight();

    // 高度越高，稳定性越低
    const stability = Math.max(0, 1.0 - (height * 0.02));
    return stability;
  }

  /**
   * 获取方块生成配置
   */
  getConfig(): BlockSpawnConfig {
    return { ...this.config };
  }

  /**
   * 更新方块生成配置
   */
  updateConfig(newConfig: Partial<BlockSpawnConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

/**
 * 创建方块管理器实例
 */
let blockManager: BlockManager | null = null;

export function getBlockManager(config?: Partial<BlockSpawnConfig>): BlockManager {
  if (!blockManager) {
    blockManager = new BlockManager(config);
  }
  return blockManager;
}