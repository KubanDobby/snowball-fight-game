import { Game } from './Game.js';
import { Renderer } from './Renderer.js';
import { Character } from './entities/Character.js';
import { Vector2 } from './utils/Vector2.js';

export class InputHandler {
  canvas: HTMLCanvasElement;
  game: Game;
  selectedEntity: Character | null;
  isDragging: boolean;
  dragStartPos: Vector2 | null;
  dragCurrentPos: Vector2 | null;
  actionState: 'IDLE' | 'MOVING' | 'AIMING' = 'IDLE';

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.canvas = canvas;
    this.game = game;
    this.selectedEntity = null;
    this.isDragging = false;
    this.dragStartPos = null;
    this.dragCurrentPos = null;

    // Bind methods
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onTouchEnd = this.onTouchEnd.bind(this);

    // Add listeners
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);

    this.canvas.addEventListener('touchstart', this.onTouchStart, { passive: false });
    window.addEventListener('touchmove', this.onTouchMove, { passive: false });
    window.addEventListener('touchend', this.onTouchEnd);
  }

  getPointerPos(e: MouseEvent | TouchEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return new Vector2(clientX - rect.left, clientY - rect.top);
  }

  onMouseDown(e: MouseEvent) {
    const screenPos = this.getPointerPos(e); // screen coords
    this.handleStart(screenPos);
  }

  onTouchStart(e: TouchEvent) {
    e.preventDefault();
    const screenPos = this.getPointerPos(e); // screen coords
    this.handleStart(screenPos);
  }

  handleStart(screenPos: Vector2) {
    // Проверка клика по персонажу игрока — используем screen-хитбокс
    const clickedEntity = this.game.entities.find(entity =>
      entity.containsScreenPoint(screenPos, this.game.renderer) && entity.team === 'player'
    );

    if (clickedEntity) {
      if (clickedEntity.state === 'STUNNED') return; // Не можем выбрать оглушённого персонажа

      const worldPos = this.game.renderer.screenToWorld(screenPos);

      if (this.selectedEntity === clickedEntity) {
        // Готовимся к прицеливанию (если уже выбран)
        this.isDragging = true;
        this.dragStartPos = worldPos;
        this.dragCurrentPos = worldPos;
        this.actionState = 'AIMING';
      } else {
        // Выбираем этого персонажа
        this.selectedEntity = clickedEntity;
        // Если мы кликнули по новому персонажу, начинаем перемещение
        this.isDragging = true;
        this.dragStartPos = worldPos;
        this.dragCurrentPos = worldPos;
        this.actionState = 'MOVING';
      }
    } else {
      // Кликнули по пустому месте
      if (this.selectedEntity) {
        // Снимаем выбор
        this.selectedEntity = null;
      }
      this.isDragging = false;
    }
  }

  onMouseMove(e: MouseEvent) {
    if (!this.isDragging) return;
    const pos = this.getPointerPos(e);
    const worldPos = this.game.renderer.screenToWorld(pos);
    this.handleMove(worldPos);
  }

  onTouchMove(e: TouchEvent) {
    if (!this.isDragging) return;
    e.preventDefault();
    const pos = this.getPointerPos(e);
    const worldPos = this.game.renderer.screenToWorld(pos);
    this.handleMove(worldPos);
  }

  handleMove(pos: Vector2) {
    this.dragCurrentPos = pos;

    if (this.selectedEntity) {
      if (this.actionState === 'MOVING') {
        // Clamp position to player zone (lower half of grid)
        this.selectedEntity.position = this.game.clampToPlayerZone(pos);
      } else if (this.actionState === 'AIMING') {
        // Just visual update for aiming line
      }
    }
  }

  onMouseUp(_e: MouseEvent) {
    this.handleEnd();
  }

  onTouchEnd(_e: TouchEvent) {
    this.handleEnd();
  }

  handleEnd() {
    if (this.isDragging && this.selectedEntity && this.actionState === 'AIMING') {
      // Throw!
      if (!this.dragStartPos || !this.dragCurrentPos) return;
      const aimVector = this.dragStartPos.subtract(this.dragCurrentPos);
      // Limit power
      const maxPower = 10;
      let power = aimVector.magnitude() * 0.1;
      if (power > maxPower) power = maxPower;

      const velocity = aimVector.normalize().multiply(power);

      // Only throw if pulled back enough
      if (aimVector.magnitude() > 10) {
        this.game.spawnSnowball(this.selectedEntity.position, velocity, this.selectedEntity);
      }
    } else if (this.actionState === 'MOVING') {
      if (this.dragStartPos && this.dragCurrentPos && this.dragStartPos.distanceTo(this.dragCurrentPos) < 5) {
        // Click only — keep selected
      } else {
        // We moved — keep selected.
      }
    }

    this.isDragging = false;
    this.dragStartPos = null;
    this.dragCurrentPos = null;
    this.actionState = 'IDLE';
  }

  update() {
    if (this.selectedEntity && this.selectedEntity.state === 'STUNNED') {
      // Lost control due to stun!
      this.selectedEntity = null;
      this.isDragging = false;
      this.actionState = 'IDLE';
    }
  }

  render(renderer: Renderer) {
    if (this.selectedEntity) {
      // Draw selection ring
      const screenPos = renderer.worldToScreen(this.selectedEntity.position);

      // Draw Aiming Line
      if (this.isDragging && this.actionState === 'AIMING') {
        const startScreen = renderer.worldToScreen(this.selectedEntity.position);
        if (!this.dragCurrentPos) return;
        const currentScreen = renderer.worldToScreen(this.dragCurrentPos);

        renderer.drawLine(startScreen, currentScreen, 'rgba(255, 0, 0, 0.5)', 2);

        if (!this.dragStartPos || !this.dragCurrentPos) return;
        const aimVector = this.dragStartPos.subtract(this.dragCurrentPos);
        const endPos = this.selectedEntity.position.add(aimVector);
        const endScreen = renderer.worldToScreen(endPos);

        renderer.drawLine(startScreen, endScreen, 'red', 2);
      }
    }
  }
}
