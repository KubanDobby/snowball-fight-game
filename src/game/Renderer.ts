import { Vector2 } from './utils/Vector2.js';

export class Renderer {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;

  // Размеры изометрической тайловой сетки
  private readonly TILE_WIDTH = 64;
  private readonly TILE_HEIGHT = 32;

  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  clear(): void {
    // Очистка полотна
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Простой фон (светлый)
    this.ctx.fillStyle = '#f0f8ff';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * Преобразование мировых координат в экранные.
   * Стандартная изометрическая проекция:
   *  screen.x = (world.x - world.y)
   *  screen.y = (world.x + world.y) / 2
   *
   * Далее происходит центрирование относительно экрана
   * и дополнительный вертикальный сдвиг.
   */
  worldToScreen(worldPos: Vector2): Vector2 {
    const screenX = (worldPos.x - worldPos.y) + this.width / 2;
    const screenY = (worldPos.x + worldPos.y) / 2 + this.height / 4;
    return new Vector2(screenX, screenY);
  }

  /**
   * Обратное преобразование: экран → мир.
   * Это инверсия формул worldToScreen.
   *
   * Пусть:
   *   A = screen.x - center.x = world.x - world.y
   *   B = (screen.y - center.y) * 2 = world.x + world.y
   *
   * Тогда:
   *   world.x = (A + B) / 2
   *   world.y = (B - A) / 2
   */
  screenToWorld(screenPos: Vector2): Vector2 {
    const adjX = screenPos.x - this.width / 2;
    const adjY = (screenPos.y - this.height / 4) * 2;

    const worldX = (adjX + adjY) / 2;
    const worldY = (adjY - adjX) / 2;

    return new Vector2(worldX, worldY);
  }

  /**
   * Отрисовка изометрической сетки.
   * gridSize — количество шагов
   * spacing — расстояние между линиями в мировых координатах.
   *
   * Линии рисуются в мировых координатах,
   * затем каждая точка проецируется в экранное пространство.
   */
  drawIsoGrid(gridSize: number = 10, spacing: number = 50): void {
    this.ctx.strokeStyle = '#e0e0e0';
    this.ctx.lineWidth = 2;

    const max = gridSize * spacing;
    this.ctx.beginPath();

    // Вертикальные линии (x фиксирован, y изменяется)
    for (let x = 0; x <= max; x += spacing) {
      const start = this.worldToScreen(new Vector2(x, 0));
      const end = this.worldToScreen(new Vector2(x, max));
      this.ctx.moveTo(start.x, start.y);
      this.ctx.lineTo(end.x, end.y);
    }

    // Горизонтальные линии (y фиксирован, x изменяется)
    for (let y = 0; y <= max; y += spacing) {
      const start = this.worldToScreen(new Vector2(0, y));
      const end = this.worldToScreen(new Vector2(max, y));
      this.ctx.moveTo(start.x, start.y);
      this.ctx.lineTo(end.x, end.y);
    }

    this.ctx.stroke();
  }

  /**
   * Рендер сущности.
   * Сущность получает контекст и сам renderer,
   * чтобы можно было использовать worldToScreen внутри entity.render().
   */
  renderEntity(entity: { render: (ctx: CanvasRenderingContext2D, renderer: Renderer) => void }): void {
    entity.render(this.ctx, this);
  }

  /**
   * Отрисовка линии.
   *
   * Здесь предполагается, что start/end — экранные координаты.
   * Если вызывающий код работает в мировых координатах,
   * он обязан предварительно выполнить проекцию world → screen.
   */
  drawLine(start: Vector2, end: Vector2, color: string = 'black', width: number = 1): void {
    this.ctx.beginPath();
    this.ctx.moveTo(start.x, start.y);
    this.ctx.lineTo(end.x, end.y);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.stroke();
  }

  /**
   * Отрисовка круга.
   * Координаты pos — экранные.
   */
  drawCircle(pos: Vector2, radius: number, color: string, fill: boolean = true): void {
    this.ctx.beginPath();
    this.ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    if (fill) {
      this.ctx.fillStyle = color;
      this.ctx.fill();
    } else {
      this.ctx.strokeStyle = color;
      this.ctx.stroke();
    }
  }
}
