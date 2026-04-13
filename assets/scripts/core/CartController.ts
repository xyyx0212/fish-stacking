import { GameState } from '../data/GameState';

/**
 * 推车控制配置
 */
export interface CartConfig {
  width: number;           // 推车宽度（像素）
  height: number;          // 推车高度（像素）
  speed: number;           // 移动速度（像素/秒）
  acceleration: number;    // 加速度（像素/秒²）
  deceleration: number;    // 减速度（像素/秒²）
  maxSpeed: number;        // 最大速度（像素/秒）
  boundaryLeft: number;    // 左边界
  boundaryRight: number;   // 右边界
  positionY: number;       // 固定Y位置
  elasticity: number;      // 边界弹性系数 0-1
}

/**
 * 推车状态
 */
export interface CartState {
  positionX: number;       // 当前位置X
  velocityX: number;       // 当前速度X
  isMoving: boolean;       // 是否正在移动
  moveDirection: number;   // 移动方向 -1:左, 0:停止, 1:右
  lastInputTime: number;   // 最后输入时间
}

/**
 * 触摸输入数据
 */
export interface TouchInput {
  startX: number;          // 触摸起始X
  startY: number;          // 触摸起始Y
  currentX: number;        // 当前触摸X
  currentY: number;        // 当前触摸Y
  isActive: boolean;       // 触摸是否激活
  timestamp: number;       // 触摸时间戳
}

/**
 * 推车控制器
 */
export class CartController {
  private config: CartConfig;
  private state: CartState;
  private touchInput: TouchInput;
  private gameState: GameState | null = null;

  constructor(config?: Partial<CartConfig>) {
    this.config = {
      width: 150,
      height: 40,
      speed: 300,
      acceleration: 800,
      deceleration: 600,
      maxSpeed: 500,
      boundaryLeft: 0,
      boundaryRight: 720, // 默认屏幕宽度
      positionY: 100,
      elasticity: 0.3,
      ...config
    };

    this.state = {
      positionX: (this.config.boundaryRight - this.config.boundaryLeft) / 2,
      velocityX: 0,
      isMoving: false,
      moveDirection: 0,
      lastInputTime: 0
    };

    this.touchInput = {
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      isActive: false,
      timestamp: 0
    };

    // 初始化位置
    this.state.positionX = this.getInitialPosition();
  }

  /**
   * 更新推车状态
   */
  update(deltaTime: number): void {
    // 处理触摸输入
    this.processTouchInput(deltaTime);

    // 更新速度
    this.updateVelocity(deltaTime);

    // 更新位置
    this.updatePosition(deltaTime);

    // 边界检测
    this.checkBoundaries();

    // 更新游戏状态（如果已设置）
    if (this.gameState) {
      this.gameState.cartPosition = this.state.positionX;
    }
  }

  /**
   * 处理触摸输入
   */
  private processTouchInput(deltaTime: number): void {
    if (!this.touchInput.isActive) {
      // 无触摸输入时，应用减速度
      if (Math.abs(this.state.velocityX) > 0) {
        const decel = this.config.deceleration * deltaTime;
        if (Math.abs(this.state.velocityX) <= decel) {
          this.state.velocityX = 0;
          this.state.isMoving = false;
          this.state.moveDirection = 0;
        } else {
          this.state.velocityX -= Math.sign(this.state.velocityX) * decel;
        }
      }
      return;
    }

    // 计算触摸移动距离
    const touchDeltaX = this.touchInput.currentX - this.touchInput.startX;
    const touchDeltaY = this.touchInput.currentY - this.touchInput.startY;

    // 忽略垂直滑动（避免误操作）
    if (Math.abs(touchDeltaY) > Math.abs(touchDeltaX) * 2) {
      return;
    }

    // 计算目标速度（基于触摸距离）
    const maxTouchDistance = 200; // 最大触摸移动距离
    const normalizedDeltaX = Math.max(-1, Math.min(1, touchDeltaX / maxTouchDistance));
    const targetVelocity = normalizedDeltaX * this.config.maxSpeed;

    // 平滑过渡到目标速度
    const acceleration = this.config.acceleration * deltaTime;
    if (targetVelocity > this.state.velocityX) {
      this.state.velocityX = Math.min(targetVelocity, this.state.velocityX + acceleration);
    } else if (targetVelocity < this.state.velocityX) {
      this.state.velocityX = Math.max(targetVelocity, this.state.velocityX - acceleration);
    }

    // 更新状态
    this.state.isMoving = Math.abs(this.state.velocityX) > 10;
    this.state.moveDirection = Math.sign(this.state.velocityX);
    this.state.lastInputTime = Date.now();
  }

  /**
   * 更新速度
   */
  private updateVelocity(deltaTime: number): void {
    // 限制最大速度
    this.state.velocityX = Math.max(
      -this.config.maxSpeed,
      Math.min(this.config.maxSpeed, this.state.velocityX)
    );

    // 微小速度时归零
    if (Math.abs(this.state.velocityX) < 5) {
      this.state.velocityX = 0;
      this.state.isMoving = false;
      this.state.moveDirection = 0;
    }
  }

  /**
   * 更新位置
   */
  private updatePosition(deltaTime: number): void {
    this.state.positionX += this.state.velocityX * deltaTime;
  }

  /**
   * 检查边界
   */
  private checkBoundaries(): void {
    const cartLeft = this.state.positionX - this.config.width / 2;
    const cartRight = this.state.positionX + this.config.width / 2;

    let hitBoundary = false;

    // 左边界检测
    if (cartLeft < this.config.boundaryLeft) {
      this.state.positionX = this.config.boundaryLeft + this.config.width / 2;
      hitBoundary = true;
    }

    // 右边界检测
    if (cartRight > this.config.boundaryRight) {
      this.state.positionX = this.config.boundaryRight - this.config.width / 2;
      hitBoundary = true;
    }

    // 边界碰撞反弹
    if (hitBoundary) {
      this.state.velocityX = -this.state.velocityX * this.config.elasticity;

      // 微小反弹速度归零
      if (Math.abs(this.state.velocityX) < 20) {
        this.state.velocityX = 0;
      }
    }
  }

  /**
   * 开始触摸
   */
  onTouchStart(x: number, y: number): void {
    this.touchInput = {
      startX: x,
      startY: y,
      currentX: x,
      currentY: y,
      isActive: true,
      timestamp: Date.now()
    };
  }

  /**
   * 触摸移动
   */
  onTouchMove(x: number, y: number): void {
    if (!this.touchInput.isActive) return;

    this.touchInput.currentX = x;
    this.touchInput.currentY = y;
  }

  /**
   * 结束触摸
   */
  onTouchEnd(): void {
    this.touchInput.isActive = false;
  }

  /**
   * 取消触摸
   */
  onTouchCancel(): void {
    this.touchInput.isActive = false;
  }

  /**
   * 移动推车到指定位置
   */
  moveToPosition(targetX: number, immediate: boolean = false): void {
    if (immediate) {
      this.state.positionX = targetX;
      this.state.velocityX = 0;
      return;
    }

    // 计算方向
    const direction = Math.sign(targetX - this.state.positionX);
    this.state.velocityX = direction * this.config.speed;
    this.state.isMoving = true;
    this.state.moveDirection = direction;
  }

  /**
   * 停止推车
   */
  stop(immediate: boolean = false): void {
    if (immediate) {
      this.state.velocityX = 0;
      this.state.isMoving = false;
      this.state.moveDirection = 0;
    } else {
      // 让自然减速度处理停止
    }
  }

  /**
   * 设置游戏状态引用
   */
  setGameState(gameState: GameState): void {
    this.gameState = gameState;
    this.gameState.cartPosition = this.state.positionX;
    this.gameState.cartWidth = this.config.width;
    this.gameState.cartSpeed = this.config.speed;
  }

  /**
   * 获取推车状态
   */
  getState(): CartState {
    return { ...this.state };
  }

  /**
   * 获取推车配置
   */
  getConfig(): CartConfig {
    return { ...this.config };
  }

  /**
   * 获取推车边界
   */
  getBounds(): { left: number; right: number; top: number; bottom: number } {
    return {
      left: this.state.positionX - this.config.width / 2,
      right: this.state.positionX + this.config.width / 2,
      top: this.config.positionY - this.config.height / 2,
      bottom: this.config.positionY + this.config.height / 2
    };
  }

  /**
   * 检查点是否在推车内
   */
  containsPoint(x: number, y: number): boolean {
    const bounds = this.getBounds();
    return x >= bounds.left && x <= bounds.right &&
           y >= bounds.top && y <= bounds.bottom;
  }

  /**
   * 获取初始位置
   */
  private getInitialPosition(): number {
    return this.config.boundaryLeft +
           (this.config.boundaryRight - this.config.boundaryLeft) / 2;
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig: Partial<CartConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // 更新位置以确保在边界内
    const cartLeft = this.state.positionX - this.config.width / 2;
    const cartRight = this.state.positionX + this.config.width / 2;

    if (cartLeft < this.config.boundaryLeft) {
      this.state.positionX = this.config.boundaryLeft + this.config.width / 2;
    }

    if (cartRight > this.config.boundaryRight) {
      this.state.positionX = this.config.boundaryRight - this.config.width / 2;
    }
  }

  /**
   * 重置推车状态
   */
  reset(): void {
    this.state = {
      positionX: this.getInitialPosition(),
      velocityX: 0,
      isMoving: false,
      moveDirection: 0,
      lastInputTime: 0
    };

    this.touchInput = {
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      isActive: false,
      timestamp: 0
    };
  }
}

/**
 * 创建推车控制器实例
 */
let cartController: CartController | null = null;

export function getCartController(config?: Partial<CartConfig>): CartController {
  if (!cartController) {
    cartController = new CartController(config);
  }
  return cartController;
}

/**
 * 虚拟摇杆控制器（可选）
 */
export class VirtualJoystickController {
  private centerX: number = 0;
  private centerY: number = 0;
  private radius: number = 80;
  private handleRadius: number = 30;
  private isActive: boolean = false;
  private handleX: number = 0;
  private handleY: number = 0;

  constructor(x: number, y: number, radius: number = 80) {
    this.centerX = x;
    this.centerY = y;
    this.radius = radius;
    this.handleX = x;
    this.handleY = y;
  }

  onTouchStart(x: number, y: number): boolean {
    const distance = Math.sqrt((x - this.centerX) ** 2 + (y - this.centerY) ** 2);
    if (distance <= this.radius) {
      this.isActive = true;
      this.handleX = x;
      this.handleY = y;
      return true;
    }
    return false;
  }

  onTouchMove(x: number, y: number): void {
    if (!this.isActive) return;

    const dx = x - this.centerX;
    const dy = y - this.centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance <= this.radius) {
      this.handleX = x;
      this.handleY = y;
    } else {
      // 限制在摇杆范围内
      const angle = Math.atan2(dy, dx);
      this.handleX = this.centerX + Math.cos(angle) * this.radius;
      this.handleY = this.centerY + Math.sin(angle) * this.radius;
    }
  }

  onTouchEnd(): void {
    this.isActive = false;
    this.handleX = this.centerX;
    this.handleY = this.centerY;
  }

  getDirection(): { x: number; y: number } {
    if (!this.isActive) return { x: 0, y: 0 };

    const dx = this.handleX - this.centerX;
    const dy = this.handleY - this.centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance === 0) return { x: 0, y: 0 };

    return {
      x: dx / distance,
      y: dy / distance
    };
  }

  getIntensity(): number {
    if (!this.isActive) return 0;

    const dx = this.handleX - this.centerX;
    const dy = this.handleY - this.centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    return Math.min(1, distance / this.radius);
  }

  isJoystickActive(): boolean {
    return this.isActive;
  }

  getPosition(): { centerX: number; centerY: number; handleX: number; handleY: number } {
    return {
      centerX: this.centerX,
      centerY: this.centerY,
      handleX: this.handleX,
      handleY: this.handleY
    };
  }
}