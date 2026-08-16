/**
 * miniGameManager.js — Мини-игра «Охота на мышек» «Вырасти дракона 2.0»
 *
 * Отвечает за механику мини-игры внутри модального окна:
 * спавн мышей, отсчёт времени, обработку кликов и выдачу награды.
 * Не зависит от игровой логики — взаимодействует с StateManager,
 * InventoryManager и UIManager для изменения состояния и UI.
 */

import StateManager from './StateManager.js';
import InventoryManager from './inventoryManager.js';
import UIManager from './uiManager.js';

// ============ КОНСТАНТЫ ============

const GAME_DURATION = 15;        // секунд на раунд
const TARGET_SCORE = 5;          // сколько мышей нужно поймать
const HAPPINESS_REWARD = 30;     // очки счастья за победу
const MOUSE_LIFETIME = 2000;     // через сколько мс мышь исчезает, если не поймана
const SPAWN_INTERVAL = 600;      // интервал спавна новых мышей (мс)
const MAX_MICE = 8;              // максимальное количество мышей на поле одновременно

// ============ ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ============

/** Генерация случайного целого числа в диапазоне [min, max] */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ============ ОСНОВНОЙ МОДУЛЬ ============

const MiniGameManager = (() => {
  // ---------- ПРИВАТНЫЕ ПЕРЕМЕННЫЕ ----------
  let active = false;               // идёт ли игра сейчас
  let score = 0;                    // поймано мышей
  let timeLeft = GAME_DURATION;     // оставшееся время в секундах
  let timerInterval = null;         // ID интервала отсчёта времени
  let spawnInterval = null;         // ID интервала спавна мышей
  let gameField = null;             // DOM-элемент поля
  let timerBar = null;              // DOM-элемент полосы времени
  let scoreDisplay = null;          // DOM-элемент счёта

  /** Очистить все таймеры и удалить мышей с поля */
  function cleanup() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (spawnInterval) {
      clearInterval(spawnInterval);
      spawnInterval = null;
    }
    if (gameField) {
      gameField.innerHTML = ''; // удаляем всех мышек
    }
  }

  /** Завершить игру (успех или провал) */
  function endGame(success) {
    if (!active) return;
    active = false;
    cleanup();

    // Обновляем интерфейс мини-игры
    if (timerBar) timerBar.style.width = '0%';
    if (scoreDisplay) scoreDisplay.textContent = `Счёт: ${score} / ${TARGET_SCORE}`;

    if (success) {
      // Награда: +30 счастья
      StateManager.modifyStats({ happiness: HAPPINESS_REWARD });
      // Случайный предмет
      const newItem = InventoryManager.addRandomItem();
      const itemName = InventoryManager.getItemNames()[newItem] || newItem;
      UIManager.showMessage(`🎉 Победа в мини-игре! +${HAPPINESS_REWARD} счастья и ${itemName} в инвентарь!`);
    } else {
      UIManager.showMessage(`😞 Неудача в мини-игре... Поймано ${score}/${TARGET_SCORE} мышек. Попробуйте ещё!`);
    }
  }

  /** Обработчик клика по мышке */
  function onMouseClick(e) {
    e.stopPropagation();
    if (!active) return;

    const mouseElement = e.currentTarget;
    mouseElement.remove();        // удаляем мышку с поля
    score++;
    if (scoreDisplay) scoreDisplay.textContent = `Счёт: ${score} / ${TARGET_SCORE}`;

    if (score >= TARGET_SCORE) {
      endGame(true);
    }
  }

  /** Создать и разместить одну мышь на поле */
  function spawnMouse() {
    if (!active || !gameField) return;
    if (gameField.children.length >= MAX_MICE) return; // ограничение

    const mouse = document.createElement('div');
    mouse.className = 'mouse-icon';
    mouse.innerHTML = '🐭';

    // Случайное положение в пределах поля (с отступами)
    const maxX = Math.max(0, gameField.clientWidth - 40);
    const maxY = Math.max(0, gameField.clientHeight - 40);
    mouse.style.left = randomInt(0, maxX) + 'px';
    mouse.style.top = randomInt(0, maxY) + 'px';
    mouse.style.position = 'absolute';

    // Обработчик клика
    mouse.addEventListener('click', onMouseClick);

    gameField.appendChild(mouse);

    // Автоматическое исчезновение через MOUSE_LIFETIME мс
    setTimeout(() => {
      if (mouse.parentNode === gameField) {
        mouse.remove();
      }
    }, MOUSE_LIFETIME);
  }

  // ---------- ПУБЛИЧНЫЙ API ----------
  return {
    /**
     * Запустить мини-игру. Инициализирует поле, таймеры и счёт.
     * @returns {boolean} true, если игра успешно запущена
     */
    start() {
      if (active) return false; // уже идёт

      // Получаем DOM-элементы (могут обновиться после открытия модального окна)
      gameField = document.getElementById('miniGameField');
      timerBar = document.getElementById('miniGameTimerBar');
      scoreDisplay = document.getElementById('miniGameScore');

      if (!gameField || !timerBar || !scoreDisplay) {
        console.error('Не найдены элементы мини-игры в DOM');
        return false;
      }

      // Сброс состояния
      active = true;
      score = 0;
      timeLeft = GAME_DURATION;
      cleanup(); // на всякий случай
      gameField.innerHTML = ''; // очистить поле
      timerBar.style.width = '100%';
      scoreDisplay.textContent = `Счёт: 0 / ${TARGET_SCORE}`;

      // Запуск таймера (каждые 100 мс)
      timerInterval = setInterval(() => {
        if (!active) return;
        timeLeft -= 0.1;
        if (timeLeft <= 0) {
          timeLeft = 0;
          endGame(false);
        } else {
          const percent = (timeLeft / GAME_DURATION) * 100;
          timerBar.style.width = Math.max(0, percent) + '%';
        }
      }, 100);

      // Запуск спавна мышей
      spawnInterval = setInterval(() => {
        if (!active) return;
        if (score >= TARGET_SCORE) {
          endGame(true);
          return;
        }
        spawnMouse();
      }, SPAWN_INTERVAL);

      return true;
    },

    /**
     * Принудительно завершить мини-игру без награды.
     * Используется при закрытии модального окна или других прерываниях.
     */
    forceStop() {
      if (!active) return;
      active = false;
      cleanup();
      if (timerBar) timerBar.style.width = '0%';
      if (scoreDisplay) scoreDisplay.textContent = `Счёт: 0 / ${TARGET_SCORE}`;
    },

    /** Активна ли мини-игра в данный момент */
    isActive() {
      return active;
    }
  };
})();

export default MiniGameManager;