import { Renderer } from '../Renderer.js';
import { Vector2 } from '../utils/Vector2.js';

export const sprites = {
  front: new Image(),
  back: new Image(),
};

sprites.front.src = 'assets/char_front.png';
sprites.back.src = 'assets/char_back.png';


export class Character {
  position: Vector2;
  team: 'player' | 'enemy';
  color: string;
  velocity: Vector2;
  state: 'IDLE' | 'MOVING' | 'STUNNED' | 'AIMING' | 'ELIMINATED';
  stunDuration: number;
  targetPosition: Vector2 | null;
  speed: number;
  hp: number;
  aimTimer: number;
  aimTarget: Character | null;

  // HITBOX properties (screen-space size & offset used for selection / collisions)
  hitboxWidth: number = 30;
  hitboxHeight: number = 55;
  // Top offset from screen position to hitbox top (matches drawing in render)
  hitboxTopOffset: number = -65;

  constructor(position: Vector2, team: 'player' | 'enemy') {
    this.position = position; // Vector2
    this.team = team; // 'player' or 'enemy'
    this.color = team === 'player' ? '#3498db' : '#e74c3c';
    this.velocity = new Vector2(0, 0);

    this.state = 'IDLE'; // IDLE, MOVING, STUNNED, AIMING
    this.stunDuration = 0;
    this.targetPosition = null;
    this.speed = 100;
    this.hp = 3;
    this.aimTimer = 0;
    this.aimTarget = null;
  }

  // Возвращает хитбокс в screen-координатах
  getScreenHitbox(renderer: Renderer) {
    const screenPos = renderer.worldToScreen(this.position);
    const x = screenPos.x - this.hitboxWidth / 2;
    const y = screenPos.y + this.hitboxTopOffset;
    return { x, y, width: this.hitboxWidth, height: this.hitboxHeight };
  }

  // Проверяет попадает ли точка в хитбокс (точка — screen-координаты относительно canvas)
  containsScreenPoint(point: Vector2, renderer: Renderer): boolean {
    const hb = this.getScreenHitbox(renderer);
    return (
      point.x >= hb.x &&
      point.x <= hb.x + hb.width &&
      point.y >= hb.y &&
      point.y <= hb.y + hb.height
    );
  }

  update(deltaTime: number) {
    if (this.state === 'ELIMINATED') return;

    if (this.state === 'STUNNED') {
      this.stunDuration -= deltaTime;
      if (this.stunDuration <= 0) {
        this.state = 'IDLE';
        this.color = this.team === 'player' ? '#3498db' : '#e74c3c';
      }
      return;
    }

    if (this.targetPosition) {
      const dist = this.position.distanceTo(this.targetPosition);
      if (dist < 5) {
        this.position = this.targetPosition;
        this.targetPosition = null;
        this.state = 'IDLE';
      } else {
        const dir = this.targetPosition.subtract(this.position).normalize();
        this.position = this.position.add(dir.multiply(this.speed * deltaTime));
        this.state = 'MOVING';
      }
    }
  }

  moveTo(pos: Vector2, clampFn?: (pos: Vector2) => Vector2) {
    if (this.state === 'STUNNED' || this.state === 'ELIMINATED') return;
    this.targetPosition = clampFn ? clampFn(pos) : pos;
    this.state = 'MOVING';
  }

  hit() {
    if (this.state === 'ELIMINATED') return;
    if (this.state === 'STUNNED') return; // Already stunned

    this.hp--;
    if (this.hp <= 0) {
      this.state = 'ELIMINATED';
      this.color = '#7f8c8d'; // Dark grey
      console.log(this.team + ' unit eliminated!');
    } else {
      this.state = 'STUNNED';
      this.stunDuration = 2.0; // 2 seconds stun
      this.color = '#95a5a6'; // Greyed out
      console.log(this.team + ' unit stunned! HP: ' + this.hp);
    }
  }

  render(ctx: CanvasRenderingContext2D, renderer: Renderer) {
    const screenPos = renderer.worldToScreen(this.position);
    const isMoving = this.state === 'MOVING';
    const time = performance.now() / 100;
    const bounceEffect = isMoving ? Math.sin(time) * 1 : 0;

    // Рисуем тень
    ctx.beginPath();
    ctx.ellipse(screenPos.x, screenPos.y - 10, (this.state === 'MOVING' ? 15 - bounceEffect : 15), 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fill();


    const img = this.team === 'player' ? sprites.back : sprites.front;
    const w = img.width;
    const h = img.height;

    const drawY = screenPos.y - (isMoving ? 15 : 10);

    const scale = 0.2;
    const drawX = screenPos.x - (w * scale) / 2;
    const drawImgY = (drawY - h * scale) + bounceEffect;
    const drawWidth = w * scale;
    const drawHeight = h * scale;
    ctx.drawImage(img, drawX, drawImgY, drawWidth, drawHeight);
    
    // Отрисовать область стояния персонажа (хитбокс)
    // ctx.fillStyle = 'rgba(255, 0, 0, 0.01)';
    // ctx.strokeStyle = 'rgba(255, 0, 0, 0.75)';
    // const hb = this.getScreenHitbox(renderer);
    // ctx.beginPath();
    // ctx.rect(hb.x, hb.y, hb.width, hb.height);
    // ctx.stroke();
    // ctx.fill();

    // Эффект оглушения
    if (this.state === 'STUNNED') {
      ctx.font = '20px Arial';
      ctx.fillStyle = 'yellow';
      ctx.fillText('💫', screenPos.x - 10, drawY - 65);
    }

    // Эффект HP = 0
    if (this.state === 'ELIMINATED') {
      ctx.font = '20px Arial';
      ctx.fillStyle = 'red';
      ctx.fillText('❌', screenPos.x - 10, drawY - 65);
    } else {
      // Рисуем HP персонажа
      for (let i = 0; i < this.hp; i++) {
        ctx.beginPath();
        ctx.arc(screenPos.x - 10 + i * 10, drawY + 15, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#2ecc71';
        ctx.fill();
      }
    }
  }
}
