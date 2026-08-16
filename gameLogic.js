/**
 * gameLogic.js — Основная игровая механика «Вырасти дракона 2.0»
 *
 * Модуль реализует все действия игрока (кормление, игра, лечение, бонусы),
 * обработку игрового времени (тиков), эволюцию, проверку достижений,
 * расчёт победных очков и завершение игры.
 * Использует StateManager для доступа к данным и UIManager для визуализации.
 */

import StateManager from './StateManager.js';
import UIManager from './uiManager.js';

// ============ КОНСТАНТЫ ============

/** Пороговые значения возраста для перехода на новую стадию */
const STAGE_THRESHOLDS = {
  egg: 5,
  hatchling: 10,
  teen: 15,
  adult: Infinity
};

/** Базовые значения изменения голода и счастья за один тик */
const BASE_HUNGER_DEC = 2;
const BASE_HAPPINESS_DEC = 2;
const HUNGER_DEC_MOD = { lazy: 1, active: 3 };   // переопределение для характеров
const HAPPINESS_DEC_MOD = { moody: 3 };           // модификатор счастья

/** Пороги для здоровья при низких/высоких показателях */
const LOW_STAT_THRESHOLD = 20;
const HIGH_STAT_THRESHOLD = 50;
const HEALTH_DEC_LOW = 4;
const HEALTH_INC_HIGH = 1;

/** Названия предметов для сообщений */
const ITEM_NAMES = {
  apple: '🍎 Яблоко',
  fish: '🐟 Рыба',
  ball: '⚽ Мяч',
  potion: '🧪 Зелье'
};

// ============ ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ============

/** Генерация случайного характера */
function randomPersonality() {
  const types = ['lazy', 'active', 'moody'];
  return types[Math.floor(Math.random() * types.length)];
}

/** Отображение сообщения о смерти дракона */
function showDeathMessage(message) {
  const modalContent = document.getElementById('deathMessage');
  if (modalContent) modalContent.innerHTML = message;
  UIManager.showModal('death');
}

// ============ ОСНОВНОЙ МОДУЛЬ ============

const GameLogic = (() => {
  // ---------- ПРИВАТНЫЕ МЕТОДЫ ----------

  /** Проверка, не завершена ли игра (блокирует действия) */
  function guardAction() {
    if (StateManager.isGameEnded()) {
      if (StateManager.isDead()) {
        UIManager.showMessage('Дракон мёртв. Нажмите Сброс для новой игры.', true);
      } else {
        UIManager.showMessage('Игра завершена. Нажмите Сброс.', true);
      }
      return false;
    }
    return true;
  }

  /** Определение текущих скоростей убыли голода и счастья */
  function getDecayRates() {
    const state = StateManager.getState();
    let hungerDec = BASE_HUNGER_DEC;
    let happinessDec = BASE_HAPPINESS_DEC;

    if (state.personality === 'lazy') {
      hungerDec = HUNGER_DEC_MOD.lazy;
    } else if (state.personality === 'active') {
      hungerDec = HUNGER_DEC_MOD.active;
    } else if (state.personality === 'moody') {
      happinessDec = HAPPINESS_DEC_MOD.moody;
    }

    return { hungerDec, happinessDec };
  }

  /** Обновление здоровья в зависимости от голода и счастья */
  function updateHealthFromStats(hunger, happiness) {
    const state = StateManager.getState();
    if (state.dead || state.gameEnded) return;

    if (hunger <= LOW_STAT_THRESHOLD || happiness <= LOW_STAT_THRESHOLD) {
      // Здоровье падает при плохих условиях
      StateManager.modifyStats({ health: -HEALTH_DEC_LOW });
    } else if (hunger > HIGH_STAT_THRESHOLD && happiness > HIGH_STAT_THRESHOLD) {
      // Медленное восстановление при хороших условиях
      StateManager.modifyStats({ health: HEALTH_INC_HIGH });
    }
  }

  /** Проверка, не умер ли дракон (health <= 0) */
  function checkDeath() {
    const state = StateManager.getState();
    if (state.health <= 0 && !state.dead) {
      StateManager.updateState({ health: 0, gameEnded: true, dead: true });
      showDeathMessage('💔 Ваш дракон умер от истощения и болезней. Попробуйте лучше заботиться о нём в следующий раз!');
      return true;
    }
    return false;
  }

  /** Проверка и переход на новую стадию развития */
  function checkStageProgression() {
    const state = StateManager.getState();
    let newStage = state.stage;

    // Порядок стадий: egg -> hatchling -> teen -> adult
    if (state.stage === 'egg' && state.age >= STAGE_THRESHOLDS.egg) {
      newStage = 'hatchling';
    } else if (state.stage === 'hatchling' && state.age >= STAGE_THRESHOLDS.hatchling) {
      newStage = 'teen';
    } else if (state.stage === 'teen' && state.age >= STAGE_THRESHOLDS.teen) {
      newStage = 'adult';
    }

    if (newStage !== state.stage) {
      StateManager.updateState({ stage: newStage });
      UIManager.animate('stageChange');
      UIManager.showMessage(`🎉 Дракон вырос! Теперь он ${newStage === 'hatchling' ? 'Детёныш' : newStage === 'teen' ? 'Юный дракон' : 'Взрослый дракон'}!`);
      return true;
    }
    return false;
  }

  // ---------- ПУБЛИЧНЫЙ API ----------

  return {
    /**
     * Действие: покормить дракона.
     * Добавляет голод и немного здоровья.
     */
    feed() {
      if (!guardAction()) return;
      const state = StateManager.getState();
      if (state.hunger > 95) {
        UIManager.showMessage('Дракон сыт, он отказывается от еды.', true);
        return;
      }
      StateManager.modifyStats({ hunger: 15, health: 2 });
      UIManager.animate('feed');
      this.checkAchievements();   // проверить, не открылись ли достижения
    },

    /**
     * Действие: поиграть с драконом.
     * Добавляет счастье, но немного повышает голод.
     */
    play() {
      if (!guardAction()) return;
      const state = StateManager.getState();
      if (state.happiness > 95) {
        UIManager.showMessage('Дракон устал играть, дайте ему отдохнуть.', true);
        return;
      }
      StateManager.modifyStats({ happiness: 15, hunger: -5 });
      UIManager.animate('play');
      this.checkAchievements();
    },

    /**
     * Действие: полечить дракона.
     * Восстанавливает здоровье, но немного снижает счастье.
     */
    heal() {
      if (!guardAction()) return;
      const state = StateManager.getState();
      if (state.health > 95) {
        UIManager.showMessage('Дракон здоров, лечение не требуется.', true);
        return;
      }
      StateManager.modifyStats({ health: 20, happiness: -3 });
      UIManager.animate('heal');
      this.checkAchievements();
    },

    /**
     * Ежедневный бонус (можно получить раз в реальные сутки).
     * Добавляет предметы в инвентарь.
     */
    dailyBonus() {
      if (!guardAction()) return;
      const today = new Date().toDateString();
      const state = StateManager.getState();
      if (state.lastDaily === today) {
        alert('Вы уже получали бонус сегодня!');
        return;
      }
      StateManager.updateState({ lastDaily: today });
      StateManager.addItem('apple', 2);
      StateManager.addItem('fish', 1);
      StateManager.addItem('ball', 1);
      UIManager.showMessage('🎁 Ежедневный бонус: 2 яблока, рыба и мяч!');
      // Обновить инвентарь в UI, если окно открыто
      if (document.getElementById('inventoryModal').classList.contains('active')) {
        UIManager.renderInventory(StateManager.getInventory());
      }
    },

    /**
     * Обработка одного игрового тика (вызывается TimeManager).
     * Увеличивает возраст, меняет голод/счастье/здоровье, проверяет стадии и смерть.
     */
    processTick() {
      if (StateManager.isGameEnded()) return;

      const state = StateManager.getState();
      const { hungerDec, happinessDec } = getDecayRates();

      // Увеличение возраста
      StateManager.updateState({ age: state.age + 1 }, false); // не сохранять сразу
      UIManager.animate('ageTick');

      // Изменение голода и счастья
      StateManager.modifyStats({ hunger: -hungerDec, happiness: -happinessDec });

      const newState = StateManager.getState();
      updateHealthFromStats(newState.hunger, newState.happiness);

      // Проверка смерти
      if (checkDeath()) return;

      // Проверка смены стадии
      const stageChanged = checkStageProgression();

      // Обновление UI (выполняется в конце тика, чтобы отобразить все изменения разом)
      UIManager.updateStats(StateManager.getState());

      // Если стадия изменилась, дополнительная анимация уже запущена в checkStageProgression
      if (stageChanged) {
        // Можно добавить дополнительную логику (например, авто-эволюция не требуется)
      }

      // Проверка достижений (каждый тик)
      this.checkAchievements();

      // Явное сохранение состояния (после всех изменений)
      StateManager.save();
    },

    /**
     * Выбор стихии для взрослого дракона.
     * @param {'fire'|'ice'|'magic'} element
     */
    evolve(element) {
      if (!guardAction()) return;
      const state = StateManager.getState();
      if (state.stage !== 'adult' || state.element !== 'normal') {
        UIManager.showMessage('Эволюция недоступна на текущей стадии.', true);
        return;
      }
      StateManager.updateState({ element });
      const elementNames = { fire: '🔥 Огненный', ice: '❄️ Ледяной', magic: '✨ Магический' };
      UIManager.showMessage(`${elementNames[element]} дракон!`);
      UIManager.hideAllModals(); // закрываем окно эволюции
      UIManager.updateStats(StateManager.getState());
    },

    /**
     * Использование предмета из инвентаря.
     * @param {string} itemType - 'apple', 'fish', 'ball', 'potion'
     * @returns {boolean} true, если предмет был использован
     */
    useItem(itemType) {
      if (!guardAction()) return false;

      // Проверяем наличие предмета и удаляем 1 шт.
      if (!StateManager.removeItem(itemType, 1)) {
        UIManager.showMessage('Предмета нет в инвентаре.', true);
        return false;
      }

      // Применяем эффекты
      switch (itemType) {
        case 'apple':
          StateManager.modifyStats({ hunger: 12, health: 3 });
          break;
        case 'fish':
          StateManager.modifyStats({ hunger: 20, happiness: -3 });
          break;
        case 'ball':
          StateManager.modifyStats({ happiness: 18, hunger: -2 });
          break;
        case 'potion':
          StateManager.modifyStats({ health: 35 });
          break;
      }

      // Отмечаем использование типа предмета (для достижения "Коллекционер")
      StateManager.addUsedItemType(itemType);

      // Проверяем достижение "Коллекционер"
      if (StateManager.isCollectorConditionMet() && !StateManager.getAchievements().collector) {
        StateManager.setAchievement('collector', true);
        UIManager.showMessage('🏆 Достижение: Коллекционер! Использованы все виды предметов');
      }

      UIManager.showMessage(`Использован предмет: ${ITEM_NAMES[itemType]}`);
      UIManager.renderInventory(StateManager.getInventory());
      UIManager.updateStats(StateManager.getState());
      this.checkAchievements(); // проверить остальные достижения
      return true;
    },

    /**
     * Проверка и обновление достижений (заботливый, долгожитель).
     * Может вызываться после действий или тиков.
     */
    checkAchievements() {
      const state = StateManager.getState();
      let updated = false;

      // Достижение "Заботливый" – все параметры > 90
      if (!state.achievements.caretaker && state.hunger > 90 && state.happiness > 90 && state.health > 90) {
        StateManager.setAchievement('caretaker', true);
        UIManager.showMessage('🏆 Достижение: Заботливый хозяин! +500 очков к победе');
        updated = true;
      }

      // Достижение "Долгожитель" – возраст > 20
      if (!state.achievements.elder && state.age > 20) {
        StateManager.setAchievement('elder', true);
        UIManager.showMessage('🏆 Достижение: Долгожитель! +500 очков');
        updated = true;
      }

      // Если достижения изменились, обновляем UI
      if (updated) {
        UIManager.updateAchievements(StateManager.getAchievements());
      }
    },

    /**
     * Расчёт итоговых очков победы на основе текущего состояния.
     * @returns {number} количество очков
     */
    calculateVictoryPoints() {
      const state = StateManager.getState();
      let points = state.age * 10;
      const avgStat = (state.hunger + state.happiness + state.health) / 3;
      points += avgStat * 5;
      if (state.element === 'fire') points += 200;
      if (state.element === 'ice') points += 200;
      if (state.element === 'magic') points += 300;
      if (state.achievements.caretaker) points += 500;
      if (state.achievements.collector) points += 500;
      if (state.achievements.elder) points += 500;
      const totalItems = Object.values(state.inventory).reduce((sum, count) => sum + count, 0);
      points += totalItems * 20;
      if (state.age >= 30) points += 300;
      if (state.age >= 50) points += 500;
      if (state.hunger === 100 && state.happiness === 100 && state.health === 100) points += 1000;
      return Math.floor(points);
    },

    /**
     * Попытка завершить игру победой (кнопка «Завершить путь»).
     * Условия: взрослый дракон, выбрана стихия, все три достижения.
     */
    performVictory() {
      if (StateManager.isGameEnded()) return;
      const state = StateManager.getState();
      const canWin = state.stage === 'adult' && state.element !== 'normal' &&
                     state.achievements.caretaker && state.achievements.collector && state.achievements.elder;
      if (!canWin) {
        UIManager.showMessage('Не все условия победы выполнены.', true);
        return;
      }
      const points = this.calculateVictoryPoints();
      const detailsHTML = `
        <p>🐉 Ваш дракон завершил путь!</p>
        <p>Итоговые очки: <strong>${points}</strong></p>
        <p>Спасибо за игру!</p>
      `;
      const victoryDetails = document.getElementById('victoryDetails');
      if (victoryDetails) victoryDetails.innerHTML = detailsHTML;
      StateManager.updateState({ gameEnded: true });
      UIManager.showModal('victory');
    },

    /**
     * Полный сброс игры (начало заново).
     */
    resetGame() {
      StateManager.resetState();
      // Устанавливаем случайный характер
      const newPersonality = randomPersonality();
      StateManager.updateState({ personality: newPersonality }, false);
      UIManager.resetUI();
      UIManager.updateStats(StateManager.getState());
      UIManager.hideAllModals();
      // Обнуляем счётчик использованных предметов (уже очищен в resetState)
      StateManager.save();
    },

    /** Получить текущее состояние (прокси) */
    getState() {
      return StateManager.getState();
    }
  };
})();

export default GameLogic;