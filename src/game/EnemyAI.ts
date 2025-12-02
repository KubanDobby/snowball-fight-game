import { Character } from './entities/Character.js';
import { Game } from './Game.js';
import { Vector2 } from './utils/Vector2.js';

export class EnemyAI {
  game: Game;
  activeEnemy: Character | null; // Только один активный враг

  constructor(game: Game) {
    this.game = game;
    this.activeEnemy = null;
  }

  update(deltaTime: number) {
    const enemies = this.game.entities.filter(e => e.team === 'enemy');
    const players = this.game.entities.filter(e => e.team === 'player');

    // Если есть активный враг, обрабатываем его
    if (this.activeEnemy && this.activeEnemy.state !== 'STUNNED') {
      if (this.activeEnemy.state === 'AIMING') {
        this.activeEnemy.aimTimer -= deltaTime;
        if (this.activeEnemy.aimTimer <= 0) {
          this.throwSnowball(this.activeEnemy);
          this.activeEnemy = null; // Освобождаем слот после атаки
        }
      }
      // Если враг закончил движение или другое действие, освобождаем его
      else if (this.activeEnemy.state === 'IDLE') {
        this.activeEnemy = null;
      }
    } else {
      this.activeEnemy = null; // Сброс, если враг был уничтожен или оглушён
    }

    // Если нет активного врага, выбираем нового
    if (!this.activeEnemy) {
      // Находим врагов, которые могут действовать
      const availableEnemies = enemies.filter(enemy => 
        enemy.state !== 'STUNNED' && enemy.state === 'IDLE'
      );

      if (availableEnemies.length > 0) {
        // Выбираем случайного врага для действия
        if (Math.random() < 0.02) { // 2% шанс выбрать врага каждый кадр
          const randomEnemy = availableEnemies[Math.floor(Math.random() * availableEnemies.length)];
          this.makeDecision(randomEnemy, players);
          this.activeEnemy = randomEnemy;
        }
      }
    }
  }

  makeDecision(enemy: Character, players: Character[]) {
    const action = Math.random() < 0.6 ? 'MOVE' : 'ATTACK';

    if (action === 'MOVE') {
      // Перемещаемся в случайную точку в верхней половине поля
      const halfGrid = this.game.maxBound / 2;
      const x = Math.random() * this.game.maxBound;
      const y = Math.random() * halfGrid; // Только верхняя половина
      enemy.moveTo(new Vector2(x, y), (pos) => this.game.clampToEnemyZone(pos));
    } else if (action === 'ATTACK') {
      // Ищем ближайшего игрока
      let nearest = null;
      let minDst = Infinity;
      players.forEach(p => {
        const d = p.position.distanceTo(enemy.position);
        if (d < minDst) {
          minDst = d;
          nearest = p;
        }
      });

      if (nearest) {
        enemy.state = 'AIMING';
        enemy.aimTarget = nearest;
        enemy.aimTimer = 1.0 + Math.random(); // 1-2 секунды прицеливания
      }
    }
  }

  throwSnowball(enemy: Character) {
    if (!enemy.aimTarget) {
      enemy.state = 'IDLE';
      return;
    }

    // Вычисляем направление и силу броска
    const targetPos = enemy.aimTarget.position;
    const dir = targetPos.subtract(enemy.position).normalize();
    const power = 8 + Math.random() * 4; // Сила броска от 8 до 12

    this.game.spawnSnowball(enemy.position, dir.multiply(power), enemy);

    enemy.state = 'IDLE';
    enemy.aimTarget = null;
  }
}