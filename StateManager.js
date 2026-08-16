/**
 * stateManager.js — Центральное хранилище состояния игры «Вырасти дракона 2.0»
 * 
 * Модуль управляет всеми данными дракона: параметры, инвентарь, достижения,
 * а также сохраняет/загружает их из localStorage.
 * Предоставляет безопасные методы для чтения и изменения состояния.
 */

// ============ ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ============

/** Приведение числа к диапазону [0, 100] */
function clampStat(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Создание копии состояния "по умолчанию" (начало новой игры) */
function getDefaultState() {
  return {
    age: 0,
    stage: 'egg',                // egg | hatchling | teen | adult
    personality: '',             // lazy | active | moody
    element: 'normal',           // normal | fire | ice | magic
    hunger: 100,
    happiness: 100,
    health: 100,
    inventory: {
      apple: 3,
      fish: 2,
      ball: 1,
      potion: 1
    },
    achievements: {
      caretaker: false,
      collector: false,
      elder: false
    },
    lastDaily: null,             // строка даты (Date.toDateString()), когда был получен ежедневный бонус
    gameEnded: false,            // игра завершена (победой или смертью)
    dead: false,                 // дракон мёртв
    tutorialShown: false,        // обучение уже показывалось
    // Множество использованных типов предметов (для достижения "Коллекционер")
    // Хранится отдельно и не сохраняется в JSON напрямую, конвертируется в массив
    usedItemsSet: new Set()
  };
}

// ============ ОСНОВНОЙ МОДУЛЬ ============

const StateManager = (() => {
  // ---------- ПРИВАТНЫЕ ПЕРЕМЕННЫЕ ----------
  let state = getDefaultState();

  // ---------- ПРИВАТНЫЕ МЕТОДЫ ----------

  /** Валидация и обновление параметров голода/счастья/здоровья */
  function applyStatChanges(changes) {
    if (changes.hunger !== undefined) state.hunger = clampStat(state.hunger + changes.hunger);
    if (changes.happiness !== undefined) state.happiness = clampStat(state.happiness + changes.happiness);
    if (changes.health !== undefined) state.health = clampStat(state.health + changes.health);
  }

  /** Сохранение текущего состояния в localStorage */
  function saveToStorage() {
    try {
      const serializable = {
        age: state.age,
        stage: state.stage,
        personality: state.personality,
        element: state.element,
        hunger: state.hunger,
        happiness: state.happiness,
        health: state.health,
        inventory: { ...state.inventory },
        achievements: { ...state.achievements },
        lastDaily: state.lastDaily,
        gameEnded: state.gameEnded,
        dead: state.dead,
        tutorialShown: state.tutorialShown,
        // Set преобразуем в массив для JSON
        usedItems: Array.from(state.usedItemsSet)
      };
      localStorage.setItem('dragonSaga', JSON.stringify(serializable));
    } catch (e) {
      console.warn('Ошибка сохранения игры:', e);
    }
  }

  // ---------- ПУБЛИЧНЫЙ API ----------
  return {
    /**
     * Получить копию текущего состояния (только для чтения).
     * @returns {Object} поверхностная копия объекта состояния
     */
    getState() {
      return { ...state };
    },

    /**
     * Обновить состояние частично (например, при действии пользователя).
     * @param {Object} changes - объект с полями, которые нужно изменить
     *   Может содержать:
     *   - age (число) – новое значение возраста
     *   - stage (строка) – новая стадия
     *   - personality (строка) – характер
     *   - element (строка) – стихия
     *   - hunger, happiness, health (число) – абсолютные или относительные изменения (если использовать специальные ключи ниже)
     *     Вместо абсолютных значений можно передать объекты вида { hunger: delta } – см. applyStatChanges
     *     Здесь реализовано просто: если передано число, то оно заменяется (после clamp).
     *     Но лучше отдельно вызывать applyStatChanges. Упростим: здесь принимаем абсолютные значения.
     *   - inventory: { apple: 5, ... } – полная замена инвентаря
     *   - achievements: { ... } – полная замена достижений
     *   - lastDaily, gameEnded, dead, tutorialShown – соответствующие флаги
     * @param {boolean} [autoSave=true] - автоматически сохранять после изменения
     */
    updateState(changes, autoSave = true) {
      // Числовые параметры (голод, счастье, здоровье) обрабатываем отдельно для clamp
      if (changes.hunger !== undefined) state.hunger = clampStat(changes.hunger);
      if (changes.happiness !== undefined) state.happiness = clampStat(changes.happiness);
      if (changes.health !== undefined) state.health = clampStat(changes.health);
      // Остальные поля заменяем как есть (при условии, что они соответствуют типу)
      if (changes.age !== undefined) state.age = Math.max(0, changes.age);
      if (changes.stage !== undefined) state.stage = changes.stage;
      if (changes.personality !== undefined) state.personality = changes.personality;
      if (changes.element !== undefined) state.element = changes.element;
      if (changes.inventory !== undefined) state.inventory = { ...changes.inventory };
      if (changes.achievements !== undefined) state.achievements = { ...changes.achievements };
      if (changes.lastDaily !== undefined) state.lastDaily = changes.lastDaily;
      if (changes.gameEnded !== undefined) state.gameEnded = changes.gameEnded;
      if (changes.dead !== undefined) state.dead = changes.dead;
      if (changes.tutorialShown !== undefined) state.tutorialShown = changes.tutorialShown;
      // Обновление usedItemsSet, если передан массив
      if (changes.usedItems) {
        state.usedItemsSet = new Set(changes.usedItems);
      }

      if (autoSave) saveToStorage();
    },

    /**
     * Удобный метод для изменения голода/счастья/здоровья путём прибавления дельты.
     * @param {Object} deltas - { hunger: число, happiness: число, health: число }
     */
    modifyStats(deltas) {
      applyStatChanges(deltas);
      saveToStorage();
    },

    /** Проверка, завершена ли игра (победа или смерть) */
    isGameEnded() {
      return state.gameEnded;
    },

    /** Проверка, мёртв ли дракон */
    isDead() {
      return state.dead;
    },

    /** Получить количество предмета в инвентаре */
    getItemCount(itemType) {
      return state.inventory[itemType] || 0;
    },

    /** Добавить предмет в инвентарь */
    addItem(itemType, quantity = 1) {
      if (!state.inventory.hasOwnProperty(itemType)) {
        console.warn(`Неизвестный предмет: ${itemType}`);
        return;
      }
      state.inventory[itemType] += quantity;
      saveToStorage();
    },

    /** Удалить предмет из инвентаря (если есть) */
    removeItem(itemType, quantity = 1) {
      if (state.inventory[itemType] && state.inventory[itemType] >= quantity) {
        state.inventory[itemType] -= quantity;
        if (state.inventory[itemType] < 0) state.inventory[itemType] = 0;
        saveToStorage();
        return true; // успешно удалено
      }
      return false; // недостаточно предметов
    },

    /** Зарегистрировать использование типа предмета (для достижения "Коллекционер") */
    addUsedItemType(itemType) {
      state.usedItemsSet.add(itemType);
      saveToStorage();
    },

    /** Получить количество использованных уникальных типов предметов */
    getUsedItemTypesCount() {
      return state.usedItemsSet.size;
    },

    /** Проверить, достигнуто ли условие "Коллекционер" (использованы все 4 типа) */
    isCollectorConditionMet() {
      return state.usedItemsSet.size >= 4;
    },

    /** Получить ссылку на объект инвентаря (для UI) */
    getInventory() {
      return { ...state.inventory };
    },

    /** Получить объект достижений */
    getAchievements() {
      return { ...state.achievements };
    },

    /** Установить конкретное достижение */
    setAchievement(name, value) {
      if (state.achievements.hasOwnProperty(name)) {
        state.achievements[name] = value;
        saveToStorage();
      }
    },

    /** Сброс до начального состояния и автоматическое сохранение */
    resetState() {
      state = getDefaultState();
      saveToStorage();
    },

    /** Загрузка состояния из localStorage (вызывается при старте игры) */
    loadState() {
      try {
        const saved = localStorage.getItem('dragonSaga');
        if (saved) {
          const parsed = JSON.parse(saved);
          // Восстанавливаем все поля, но с осторожностью (проверка типов)
          state.age = parsed.age ?? 0;
          state.stage = parsed.stage || 'egg';
          state.personality = parsed.personality || '';
          state.element = parsed.element || 'normal';
          state.hunger = clampStat(parsed.hunger ?? 100);
          state.happiness = clampStat(parsed.happiness ?? 100);
          state.health = clampStat(parsed.health ?? 100);
          state.inventory = parsed.inventory || { apple: 3, fish: 2, ball: 1, potion: 1 };
          state.achievements = parsed.achievements || { caretaker: false, collector: false, elder: false };
          state.lastDaily = parsed.lastDaily || null;
          state.gameEnded = parsed.gameEnded ?? false;
          state.dead = parsed.dead ?? false;
          state.tutorialShown = parsed.tutorialShown ?? false;
          // Восстанавливаем множество использованных предметов
          state.usedItemsSet = new Set(parsed.usedItems || []);
          return true; // успешно загружено
        }
      } catch (e) {
        console.warn('Ошибка загрузки сохранения:', e);
      }
      // Если сохранения нет или ошибка – используем состояние по умолчанию
      state = getDefaultState();
      saveToStorage();
      return false;
    },

    /**
     * Сохранить текущее состояние (можно вызывать вручную,
     * но обычно updateState и другие методы сохраняют автоматически)
     */
    save() {
      saveToStorage();
    }
  };
})();

// Экспорт для использования в других модулях (ES6 синтаксис)
export default StateManager;