/**
 * tutorialManager.js — Управление обучением «Вырасти дракона 2.0»
 *
 * Показывает обучающее модальное окно при первом запуске
 * или по нажатию кнопки помощи. Запоминает факт просмотра
 * через StateManager, чтобы не показывать автоматически повторно.
 */

import StateManager from './StateManager.js';
import UIManager from './uiManager.js';

const TutorialManager = (() => {
  // ---------- ПРИВАТНЫЕ ПЕРЕМЕННЫЕ ----------
  let initialized = false;

  /** Привязать обработчики кнопок закрытия/подтверждения */
  function attachListeners() {
    const closeBtn = document.getElementById('closeTutorial');
    const okBtn = document.getElementById('closeTutorialBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', handleClose);
    }
    if (okBtn) {
      okBtn.addEventListener('click', handleClose);
    }
    initialized = true;
  }

  /** Общий обработчик закрытия: скрыть окно и отметить как просмотренное */
  function handleClose() {
    UIManager.hideAllModals();                         // закрываем модальное окно
    StateManager.updateState({ tutorialShown: true }); // запоминаем, что обучение пройдено
  }

  // ---------- ПУБЛИЧНЫЙ API ----------
  return {
    /**
     * Инициализация: привязка кнопок (вызвать один раз при старте).
     */
    init() {
      if (!initialized) {
        attachListeners();
      }
    },

    /**
     * Показать обучающее окно (например, по кнопке «?»).
     */
    show() {
      UIManager.showModal('tutorial');
    },

    /**
     * Автоматически показать обучение, если оно ещё не было просмотрено.
     * Можно вызывать при старте игры после инициализации.
     */
    checkAndShowIfNeeded() {
      const state = StateManager.getState();
      if (!state.tutorialShown) {
        // Небольшая задержка, чтобы UI успел отрисоваться
        setTimeout(() => this.show(), 500);
      }
    },

    /**
     * Принудительно скрыть окно и отметить обучение как пройденное
     * (может вызываться извне, если нужно).
     */
    close() {
      handleClose();
    }
  };
})();

export default TutorialManager;