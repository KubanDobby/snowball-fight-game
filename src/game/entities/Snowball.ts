import { Renderer } from '../Renderer.js';
import { Vector2 } from '../utils/Vector2.js';

export class Snowball {
  position: Vector2;
  velocity: Vector2;
  owner: any;
  radius: number;
  active: boolean;
  gravity: number;
  friction: number;
  distanceTraveled: number;
  maxDistance: number;

  constructor(position: Vector2, velocity: Vector2, owner: any) {
    this.position = position.clone();
    this.velocity = velocity.clone();
    this.owner = owner; // Персонаж, который бросил снежок
    this.radius = 5;
    this.active = true;
    this.gravity = 0; // Гравитация для снежка (можно настроить)
    this.friction = 0.98; // RU: Трение при движении по земле, чтобы снежок замедлялся
    this.distanceTraveled = 0;
    this.maxDistance = 400; // Максимальное расстояние полета снежка
  }

  update(deltaTime: number) {
    if (!this.active) return;

    this.position = this.position.add(this.velocity.multiply(deltaTime * 60));
    this.distanceTraveled += this.velocity.magnitude() * deltaTime * 60;

    // Simple range check
    if (this.distanceTraveled > this.maxDistance) {
      this.active = false;
    }
  }

  render(ctx: CanvasRenderingContext2D, renderer: Renderer) {
    if (!this.active) return;

    const screenPos = renderer.worldToScreen(this.position);

    // Тень снежка
    ctx.beginPath();
    ctx.ellipse(screenPos.x, screenPos.y, this.radius, this.radius / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fill();

    // Снежок (слегка смещен вверх, чтобы выглядеть так, будто он летит низко или просто на земле)
    // RU: Поскольку у нас пока нет высоты 'z', мы просто нарисуем его немного выше тени
    const drawY = screenPos.y - this.radius;

    ctx.beginPath();
    ctx.arc(screenPos.x, drawY, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
