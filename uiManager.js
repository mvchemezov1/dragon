/**
 * uiManager.js — Модуль управления пользовательским интерфейсом игры «Вырасти дракона 2.0»
 *
 * Отвечает за все визуальные обновления: бары статистик, эмодзи дракона,
 * анимации, модальные окна, сообщения, чек-лист и значки достижений.
 * Не содержит игровой логики, только взаимодействие с DOM.
 */

// ========== КЭШИРОВАНИЕ DOM-ЭЛЕМЕНТОВ ==========

const DOM = {};

/**
 * Инициализация ссылок на DOM-элементы.
 * Вызывается один раз при старте приложения (после загрузки страницы).
 */
function cacheDomElements() {
  DOM.dragonImage = document.getElementById('dragonImage');
  DOM.hungerBar = document.getElementById('hungerBar');
  DOM.happinessBar = document.getElementById('happinessBar');
  DOM.healthBar = document.getElementById('healthBar');
  DOM.hungerValue = document.getElementById('hungerValue');
  DOM.happinessValue = document.getElementById('happinessValue');
  DOM.healthValue = document.getElementById('healthValue');
  DOM.ageDisplay = document.getElementById('ageDisplay');
  DOM.stageDisplay = document.getElementById('stageDisplay');
  DOM.personalityDisplay = document.getElementById('personalityDisplay');
  DOM.personalityIcon = document.getElementById('personalityIcon');
  DOM.eventLog = document.getElementById('eventLog');
  DOM.victoryChecklist = document.getElementById('victoryChecklist');
  DOM.achievementsList = document.getElementById('achievementsList');
  DOM.victoryPreview = document.getElementById('victoryPreview');
  DOM.evolveBtn = document.getElementById('evolveBtn');
  DOM.victoryBtn = document.getElementById('victoryBtn');
  DOM.inventoryItems = document.getElementById('inventoryItems');
  // Модальные окна
  DOM.modals = {
    tutorial: document.getElementById('tutorialModal'),
    inventory: document.getElementById('inventoryModal'),
    miniGame: document.getElementById('miniGameModal'),
    evolve: document.getElementById('evolveModal'),
    death: document.getElementById('deathModal'),
    victory: document.getElementById('victoryModal')
  };
}

// ========== ОСНОВНОЙ МОДУЛЬ ==========

const UIManager = (() => {
  // ---------- ПРИВАТНЫЕ МЕТОДЫ ----------

  /** Установить ширину прогресс-бара в процентах */
  function setBar(barElement, value) {
    if (barElement) barElement.style.width = Math.max(0, Math.min(100, value)) + '%';
  }

  /** Обновить текстовое значение рядом с баром */
  function setValueText(element, value) {
    if (element) element.textContent = Math.round(value);
  }

  /**
   * Получить эмодзи дракона в зависимости от стадии и стихии.
   * Логика полностью соответствует оригинальной игре.
   */
  function getDragonEmoji(stage, element) {
    if (stage === 'egg') return '🥚';
    if (stage === 'hatchling') return '🐣';
    if (stage === 'teen') {
      if (element === 'fire') return '🔥🐉';
      if (element === 'ice') return '❄️🐉';
      if (element === 'magic') return '✨🐉';
      return '🐉';
    }
    if (stage === 'adult') {
      if (element === 'fire') return '🐲🔥';
      if (element === 'ice') return '🐲❄️';
      if (element === 'magic') return '🐲✨';
      return '🐲';
    }
    return '🥚';
  }

  /** Словарь стадий */
  const stageNames = {
    egg: 'Яйцо',
    hatchling: 'Детёныш',
    teen: 'Юный дракон',
    adult: 'Взрослый дракон'
  };

  /** Словарь характеров */
  const personalityNames = {
    lazy: 'Ленивый',
    active: 'Активный',
    moody: 'Капризный'
  };

  /** Иконки характера */
  const personalityIcons = {
    lazy: '🦥',
    active: '⚡',
    moody: '😤'
  };

  // ---------- ПУБЛИЧНЫЙ API ----------

  return {
    /**
     * Инициализация UI: кэширование элементов.
     * Должен вызываться после загрузки DOM.
     */
    init() {
      cacheDomElements();
    },

    /**
     * Полное обновление всех индикаторов на основе текущего состояния.
     * @param {Object} state - объект состояния из StateManager
     */
    updateStats(state) {
      if (!DOM.dragonImage) return;

      // Обновление эмодзи дракона
      DOM.dragonImage.textContent = getDragonEmoji(state.stage, state.element);

      // Обновление полос и значений
      setBar(DOM.hungerBar, state.hunger);
      setValueText(DOM.hungerValue, state.hunger);
      setBar(DOM.happinessBar, state.happiness);
      setValueText(DOM.happinessValue, state.happiness);
      setBar(DOM.healthBar, state.health);
      setValueText(DOM.healthValue, state.health);

      // Возраст и стадия
      DOM.ageDisplay.innerHTML = `Возраст: ${state.age}`;
      DOM.stageDisplay.textContent = stageNames[state.stage] || state.stage;

      // Характер
      const personality = state.personality;
      DOM.personalityDisplay.textContent = `Характер: ${personalityNames[personality] || '???'}`;
      DOM.personalityIcon.innerHTML = personalityIcons[personality] || '';

      // Видимость кнопок эволюции и победы
      DOM.evolveBtn.style.display = (!state.gameEnded && state.stage === 'adult' && state.element === 'normal') ? 'block' : 'none';

      const canWin = !state.gameEnded && state.stage === 'adult' && state.element !== 'normal' &&
                     state.achievements.caretaker && state.achievements.collector && state.achievements.elder;
      DOM.victoryBtn.style.display = canWin ? 'block' : 'none';

      // Превью очков победы (если условия выполнены)
      if (canWin) {
        // Очки рассчитаются в gameLogic, здесь просто заглушка, можно обновить позже.
        DOM.victoryPreview.innerHTML = '🏆 Потенциальные очки победы: ?';
      } else {
        DOM.victoryPreview.innerHTML = '🏆 Выполните все условия (взрослый, стихия, 3 достижения) для победы.';
      }

      // Обновление чек-листа и достижений (их можно вызывать отдельно, но для удобства включим сюда)
      this.updateChecklist(state);
      this.updateAchievements(state.achievements);
    },

    /**
     * Обновление чек-листа целей (взрослый, стихия, достижения).
     * @param {Object} state
     */
    updateChecklist(state) {
      if (!DOM.victoryChecklist) return;
      const adult = state.stage === 'adult';
      const elementChosen = state.element !== 'normal';
      const ach = state.achievements;
      const items = [
        { label: "🐉 Взрослый дракон", done: adult },
        { label: "✨ Выбрана стихия", done: elementChosen },
        { label: "🏅 Заботливый", done: ach.caretaker },
        { label: "📦 Коллекционер", done: ach.collector },
        { label: "🐢 Долгожитель", done: ach.elder }
      ];

      DOM.victoryChecklist.innerHTML = items
        .map(item => `<div class="checklist-item ${item.done ? 'completed' : ''}">
          <i class="fas ${item.done ? 'fa-check-circle' : 'fa-circle'}"></i> ${item.label}
        </div>`)
        .join('');
    },

    /**
     * Обновление значков достижений (карусель подсказок).
     * @param {Object} achievements - объект с флагами caretaker, collector, elder
     */
    updateAchievements(achievements) {
      if (!DOM.achievementsList) return;
      DOM.achievementsList.innerHTML = `
        <span class="achievement-badge ${achievements.caretaker ? 'unlocked' : ''}">🏅 Заботливый</span>
        <span class="achievement-badge ${achievements.collector ? 'unlocked' : ''}">📦 Коллекционер</span>
        <span class="achievement-badge ${achievements.elder ? 'unlocked' : ''}">🐢 Долгожитель</span>
      `;
    },

    /**
     * Показать сообщение в области событий.
     * @param {string} text - текст сообщения
     * @param {boolean} isError - если true, то фон красноватый
     */
    showMessage(text, isError = false) {
      if (!DOM.eventLog) return;
      DOM.eventLog.textContent = text;
      DOM.eventLog.style.background = isError ? '#b34f4f' : '#0e2e30';
      // Автоматически сбрасываем фон через 3 секунды, если сообщение не изменилось
      setTimeout(() => {
        if (DOM.eventLog.textContent === text) {
          DOM.eventLog.style.background = '#0e2e30';
        }
      }, 3000);
    },

    /**
     * Запуск анимации на изображении дракона.
     * @param {'feed'|'play'|'heal'|'stageChange'|'ageTick'} animationType
     */
    animate(animationType) {
      if (!DOM.dragonImage) return;
      const classMap = {
        feed: 'feed-animation',
        play: 'play-animation',
        heal: 'heal-animation',
        stageChange: 'stage-change',
        ageTick: 'age-tick'
      };
      const className = classMap[animationType];
      if (!className) return;

      DOM.dragonImage.classList.add(className);
      // Удаляем класс после окончания анимации (время соответствует CSS)
      const durations = {
        feed: 400,
        play: 500,
        heal: 600,
        stageChange: 800,
        ageTick: 300
      };
      setTimeout(() => {
        DOM.dragonImage.classList.remove(className);
      }, durations[animationType] || 500);
    },

    /** Показать модальное окно по его ID */
    showModal(modalId) {
      const modal = DOM.modals[modalId];
      if (modal) modal.classList.add('active');
    },

    /** Скрыть все модальные окна */
    hideAllModals() {
      Object.values(DOM.modals).forEach(modal => {
        if (modal) modal.classList.remove('active');
      });
    },

    /**
     * Обновить содержимое модального окна инвентаря на основе переданного инвентаря.
     * @param {Object} inventory - { apple: число, fish: число, ball: число, potion: число }
     * @param {Array} usedItemsSet - массив использованных типов (для подсветки? не обязательно)
     */
    renderInventory(inventory) {
      if (!DOM.inventoryItems) return;
      const itemNames = {
        apple: '🍎 Яблоко',
        fish: '🐟 Рыба',
        ball: '⚽ Мяч',
        potion: '🧪 Зелье'
      };

      let html = '';
      for (const [item, count] of Object.entries(inventory)) {
        if (count > 0) {
          html += `<div class="item-card" data-item="${item}">${itemNames[item]} x${count}</div>`;
        }
      }
      if (html === '') {
        html = '<p>Инвентарь пуст. Получите предметы в мини-игре или ежедневном бонусе.</p>';
      }
      DOM.inventoryItems.innerHTML = html;
    },

    /**
     * Обновить текст превью очков победы (когда игрок близок к победе).
     * @param {number} points - количество очков
     */
    updateVictoryPreview(points) {
      if (DOM.victoryPreview) {
        DOM.victoryPreview.innerHTML = `🏆 Потенциальные очки победы: ${points}`;
      }
    },

    /**
     * Сброс UI до начального вида (например, после начала новой игры).
     * Просто вызывает updateStats с базовым состоянием.
     */
    resetUI() {
      // Вызовется извне, когда состояние сброшено
      // Здесь можно сбросить все сообщения и т.д.
      if (DOM.eventLog) {
        DOM.eventLog.textContent = '✨ Добро пожаловать! Нажми на знак вопроса для обучения.';
        DOM.eventLog.style.background = '#0e2e30';
      }
    }
  };
})();

export default UIManager;