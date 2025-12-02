import { Vector2 } from './utils/Vector2.js';

export class Renderer {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;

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
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw simple background grid or snow effect
    this.ctx.fillStyle = '#f0f8ff';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  // Isometric projection constants
  // Tile width and height for the grid
  TILE_WIDTH = 64;
  TILE_HEIGHT = 32;

  worldToScreen(worldPos: Vector2): Vector2 {
    // Standard isometric projection:
    // screen.x = (world.x - world.y)
    // screen.y = (world.x + world.y) / 2
    // We center it on the screen
    const screenX = (worldPos.x - worldPos.y) + this.width / 2;
    const screenY = (worldPos.x + worldPos.y) / 2 + this.height / 4; // Offset vertically
    return new Vector2(screenX, screenY);
  }

  screenToWorld(screenPos: Vector2): Vector2 {
    // Inverse of worldToScreen
    // screen.x - center.x = world.x - world.y
    // (screen.y - center.y) * 2 = world.x + world.y
    //
    // A = screen.x - center.x
    // B = (screen.y - center.y) * 2
    // world.x = (A + B) / 2
    // world.y = (B - A) / 2

    const adjX = screenPos.x - this.width / 2;
    const adjY = (screenPos.y - this.height / 4) * 2;

    const worldX = (adjX + adjY) / 2;
    const worldY = (adjY - adjX) / 2;

    return new Vector2(worldX, worldY);
  }

  drawIsoGrid(gridSize: number = 10, spacing: number = 50): void {
    this.ctx.strokeStyle = '#e0e0e0';
    this.ctx.lineWidth = 2;

    // Draw grid lines
    // We want to draw lines for x = 0..size, y = 0..size
    // But in world coordinates.
    // Let's just draw a patch of ground.

    const max = gridSize * spacing;

    this.ctx.beginPath();
    for (let x = 0; x <= max; x += spacing) {
      const start = this.worldToScreen(new Vector2(x, 0));
      const end = this.worldToScreen(new Vector2(x, max));
      this.ctx.moveTo(start.x, start.y);
      this.ctx.lineTo(end.x, end.y);
    }
    for (let y = 0; y <= max; y += spacing) {
      const start = this.worldToScreen(new Vector2(0, y));
      const end = this.worldToScreen(new Vector2(max, y));
      this.ctx.moveTo(start.x, start.y);
      this.ctx.lineTo(end.x, end.y);
    }
    this.ctx.stroke();
  }

  renderEntity(entity: any): void {
    // Entities now need to use the renderer to project their position
    // We can either pass 'this' to entity.render, or handle projection here.
    // Let's pass 'this' to entity.render so they can use worldToScreen.
    entity.render(this.ctx, this);
  }

  drawLine(start: Vector2, end: Vector2, color: string = 'black', width: number = 1): void {
    // Assume start/end are WORLD coordinates if we are in iso mode?
    // Or keep this as screen coordinates helper?
    // The InputHandler uses this for aiming lines.
    // Let's assume the caller will project if needed, OR we overload.
    // For now, let's keep it as SCREEN coordinates for simplicity in UI,
    // BUT InputHandler needs to project world points to screen points before calling this.
    this.ctx.beginPath();
    this.ctx.moveTo(start.x, start.y);
    this.ctx.lineTo(end.x, end.y);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.stroke();
  }

  drawCircle(pos: Vector2, radius: number, color: string, fill: boolean = true): void {
    // 'pos' is screen position here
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
