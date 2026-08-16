/**
 * timeManager.js — Управление игровым временем «Вырасти дракона 2.0»
 *
 * Модуль управляет основным игровым циклом (интервалом),
 * регулирует скорость течения времени по значению ползунка,
 * и на каждом тике вызывает основную механику через GameLogic.
 */

import GameLogic from './gameLogic.js';

const TimeManager = (() => {
  // ---------- ПРИВАТНЫЕ ПЕРЕМЕННЫЕ ----------
  let intervalId = null;
  let currentSpeed = 3;   // значение по умолчанию (диапазон 1..10)

  /**
   * Преобразование значения ползунка (1..10) в миллисекунды интервала.
   * Чем больше скорость, тем чаще тики (меньше задержка).
   */
  function speedToMilliseconds(speed) {
    // Минимальный интервал 500 мс, при скорости 10 => 500 мс,
    // при скорости 1 => 3000 мс.
    return Math.max(500, 3000 / speed);
  }

  /** Основная функция тика, вызываемая по интервалу */
  function tick() {
    // Передаём управление игровой логике
    GameLogic.processTick();
  }

  // ---------- ПУБЛИЧНЫЙ API ----------
  return {
    /**
     * Запустить или перезапустить таймер с заданной скоростью.
     * @param {number} speed - значение от 1 до 10
     */
    start(speed) {
      // Останавливаем предыдущий таймер, если был
      if (intervalId) {
        clearInterval(intervalId);
      }
      // Устанавливаем новую скорость (с валидацией)
      const validSpeed = Math.max(1, Math.min(10, speed || 3));
      currentSpeed = validSpeed;
      const delay = speedToMilliseconds(validSpeed);

      // Запускаем новый интервал
      intervalId = setInterval(tick, delay);
    },

    /** Остановить таймер (пауза) */
    stop() {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    },

    /**
     * Изменить скорость на лету (вызывается при движении ползунка).
     * @param {number} newSpeed - новое значение скорости
     */
    setSpeed(newSpeed) {
      // Просто перезапускаем таймер с новой скоростью
      this.start(newSpeed);
    },

    /**
     * Получить текущую скорость (для синхронизации с UI)
     * @returns {number}
     */
    getSpeed() {
      return currentSpeed;
    }
  };
})();

export default TimeManager;