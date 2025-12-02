import { Renderer } from './Renderer.js';
import { InputHandler } from './InputHandler.js';
import { Character } from './entities/Character.js';
import { Snowball } from './entities/Snowball.js';
import { EnemyAI } from './EnemyAI.js';
import { Vector2 } from './utils/Vector2.js';

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  renderer: Renderer;
  inputHandler: InputHandler;
  enemyAI: EnemyAI;
  entities: Character[];
  snowballs: Snowball[];
  lastTime: number;
  gameState: 'PLAYING' | 'GAMEOVER' = 'PLAYING';
  gameResult: 'VICTORY' | 'DEFEAT' | null = null;

  // Grid boundaries
  gridSize: number = 10;
  gridSpacing: number = 50;
  minBound: number = 0;
  maxBound: number;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.width = canvas.width;
    this.height = canvas.height;

    // Calculate grid boundaries
    this.maxBound = this.gridSize * this.gridSpacing;

    this.renderer = new Renderer(this.ctx, this.width, this.height);
    this.inputHandler = new InputHandler(this.canvas, this);
    this.enemyAI = new EnemyAI(this);

    this.entities = [];
    this.snowballs = [];
    this.lastTime = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.init();
  }

  init() {
    // Add some test characters
    // Players in lower half (y > maxBound/2)
    this.entities.push(new Character(new Vector2(400, 400), 'player'));
    this.entities.push(new Character(new Vector2(200, 300), 'player'));
    // Enemies in upper half (y <= maxBound/2)
    this.entities.push(new Character(new Vector2(300, 200), 'enemy'));
    this.entities.push(new Character(new Vector2(40, 100), 'enemy'));
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.renderer.resize(this.width, this.height);
  }

  start() {
    this.lastTime = performance.now();
    requestAnimationFrame((time) => this.loop(time));
  }

  loop(time: number) {
    const deltaTime = (time - this.lastTime) / 1000;
    this.lastTime = time;

    this.update(deltaTime);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update(deltaTime: number) {
    this.entities.forEach(entity => entity.update(deltaTime));
    this.inputHandler.update();
    this.enemyAI.update(deltaTime);

    // Update snowballs
    this.snowballs.forEach(snowball => snowball.update(deltaTime));
    this.snowballs = this.snowballs.filter(s => s.active);

    // Collision detection
    this.checkCollisions();

    this.checkGameOver();
  }

  checkGameOver() {
    const playersAlive = this.entities.some(e => e.team === 'player' && e.state !== 'ELIMINATED');
    const enemiesAlive = this.entities.some(e => e.team === 'enemy' && e.state !== 'ELIMINATED');

    if (!playersAlive) {
      this.gameOver('DEFEAT');
    } else if (!enemiesAlive) {
      this.gameOver('VICTORY');
    }
  }

  gameOver(result: 'VICTORY' | 'DEFEAT') {
    this.gameState = 'GAMEOVER';
    this.gameResult = result;
  }

  checkCollisions() {
    this.snowballs.forEach(snowball => {
      if (!snowball.active) return;

      this.entities.forEach(entity => {
        // Don't hit self
        if (entity === snowball.owner) return;

        // const screenPos = this.renderer.worldToScreen(entity.position);
        const snowballScreenPos = this.renderer.worldToScreen(snowball.position);

        // Используем хитбокс сущности для проверки попадания снежка
        const hb = entity.getScreenHitbox(this.renderer);

        if (
          snowballScreenPos.x >= hb.x &&
          snowballScreenPos.x <= hb.x + hb.width &&
          snowballScreenPos.y >= hb.y &&
          snowballScreenPos.y <= hb.y + hb.height
        ) {
          // Hit!
          snowball.active = false;
          // Apply stun/damage
          entity.hit();
        }
      });
    });
  }

  spawnSnowball(position: Vector2, velocity: Vector2, owner: any) {
    this.snowballs.push(new Snowball(position, velocity, owner));
  }

  private clamp(v: number, min: number, max: number): number {
    return v < min ? min : v > max ? max : v;
  }

  clampToGrid(pos: Vector2): Vector2 {
    return new Vector2(
      this.clamp(pos.x, this.minBound, this.maxBound),
      this.clamp(pos.y, this.minBound, this.maxBound),
    );
  }

  // Ограничение для команды игрока (нижняя половина сетки)
  clampToPlayerZone(pos: Vector2): Vector2 {
    const halfGrid = this.maxBound / 2;
    return new Vector2(
      this.clamp(pos.x, this.minBound, this.maxBound),
      this.clamp(pos.y, halfGrid, this.maxBound),
    );
  }

  // Ограничение для вражеской команды (верхняя половина сетки)
  clampToEnemyZone(pos: Vector2): Vector2 {
    const halfGrid = this.maxBound / 2;
    return new Vector2(
      this.clamp(pos.x, this.minBound, this.maxBound),
      this.clamp(pos.y, this.minBound, halfGrid),
    );
  }


  render() {
    this.renderer.clear();
    this.renderer.drawIsoGrid(this.gridSize, this.gridSpacing);

    // Сортируем сущности по глубине (x + y)
    // Нужно рисовать сначала сущности «дальше сзади» (меньшее x+y).
    // В изометрии:
    // x увеличивается вниз-вправо
    // y увеличивается вниз-влево
    // Поэтому «нижняя» часть экрана — это большие x и y.
    // «Верхняя» часть экрана — малые x и y.
    // Мы рисуем сверху вниз, значит — от меньшего (x+y) к большему (x+y).
    const sortedEntities = [...this.entities, ...this.snowballs].sort((a, b) => {
      return (a.position.x + a.position.y) - (b.position.x + b.position.y);
    });

    sortedEntities.forEach(entity => this.renderer.renderEntity(entity));

    // Рендеринг UI оверлеи (линии прицеливания и т.д.) через InputHandler или Renderer
    this.inputHandler.render(this.renderer);

    if (this.gameState === 'GAMEOVER') {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      this.ctx.fillRect(0, 0, this.width, this.height);

      this.ctx.font = '60px Arial';
      this.ctx.fillStyle = this.gameResult === 'VICTORY' ? '#2ecc71' : '#e74c3c';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(this.gameResult ?? '', this.width / 2, this.height / 2);

      this.ctx.font = '20px Arial';
      this.ctx.fillStyle = 'white';
      this.ctx.fillText('Перезагрузите страницу что бы начать заново', this.width / 2, this.height / 2 + 50);
    }
  }
}
