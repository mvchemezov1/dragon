/**
 * inventoryManager.js — Управление инвентарём и предметами «Вырасти дракона 2.0»
 *
 * Модуль инкапсулирует всю логику работы с предметами:
 * использование, добавление случайного предмета, получение данных для UI.
 * Взаимодействует с StateManager для изменения состояния (статистики, инвентарь, достижения).
 */

import StateManager from './StateManager.js';

// ============ КОНСТАНТЫ ЭФФЕКТОВ ПРЕДМЕТОВ ============

/** Влияние каждого предмета на параметры дракона (голод, счастье, здоровье) */
const ITEM_EFFECTS = {
  apple:  { hunger: 12, health: 3 },          // Яблоко: +12 голода, +3 здоровья
  fish:   { hunger: 20, happiness: -3 },      // Рыба: +20 голода, -3 счастья
  ball:   { happiness: 18, hunger: -2 },      // Мяч: +18 счастья, -2 голода
  potion: { health: 35 }                      // Зелье: +35 здоровья
};

/** Человеко-читаемые названия предметов с иконками */
const ITEM_NAMES = {
  apple: '🍎 Яблоко',
  fish: '🐟 Рыба',
  ball: '⚽ Мяч',
  potion: '🧪 Зелье'
};

// ============ ОСНОВНОЙ МОДУЛЬ ============

const InventoryManager = (() => {
  // ---------- ПРИВАТНЫЕ МЕТОДЫ ----------

  /**
   * Применить эффекты предмета к параметрам дракона.
   * @param {string} itemType - тип предмета
   */
  function applyItemEffects(itemType) {
    const effects = ITEM_EFFECTS[itemType];
    if (!effects) {
      console.warn(`Неизвестный тип предмета: ${itemType}`);
      return;
    }
    // Изменяем статистики через StateManager (автоматически сохраняется)
    StateManager.modifyStats(effects);
  }

  // ---------- ПУБЛИЧНЫЙ API ----------

  return {
    /**
     * Использовать предмет из инвентаря.
     * @param {string} itemType - 'apple', 'fish', 'ball', 'potion'
     * @returns {{ success: boolean, message: string, achievementUnlocked?: boolean }}
     *   Объект с результатом: успех/неудача, сообщение для UI, флаг открытия достижения.
     */
    useItem(itemType) {
      // Проверяем наличие предмета
      if (StateManager.getItemCount(itemType) <= 0) {
        return { success: false, message: 'Предмета нет в инвентаре.' };
      }

      // Пытаемся удалить 1 предмет из инвентаря
      if (!StateManager.removeItem(itemType, 1)) {
        return { success: false, message: 'Не удалось использовать предмет.' };
      }

      // Применяем эффекты
      applyItemEffects(itemType);

      // Регистрируем использование типа предмета (для достижения "Коллекционер")
      StateManager.addUsedItemType(itemType);

      // Проверяем, не открылось ли достижение "Коллекционер"
      let achievementUnlocked = false;
      if (StateManager.isCollectorConditionMet() && !StateManager.getAchievements().collector) {
        StateManager.setAchievement('collector', true);
        achievementUnlocked = true;
      }

      // Формируем сообщение
      let message = `Использован предмет: ${ITEM_NAMES[itemType]}`;
      if (achievementUnlocked) {
        message += ' 🏆 Открыто достижение "Коллекционер"!';
      }

      return { success: true, message, achievementUnlocked };
    },

    /**
     * Добавить в инвентарь случайный предмет (для мини-игр, ежедневного бонуса).
     * @returns {string} тип добавленного предмета
     */
    addRandomItem() {
      const types = Object.keys(ITEM_EFFECTS); // ['apple', 'fish', 'ball', 'potion']
      const randomType = types[Math.floor(Math.random() * types.length)];
      StateManager.addItem(randomType, 1);
      return randomType;
    },

    /**
     * Получить копию инвентаря для UI.
     * @returns {Object} { apple: число, fish: число, ball: число, potion: число }
     */
    getInventory() {
      return StateManager.getInventory();
    },

    /**
     * Количество использованных уникальных типов предметов.
     * @returns {number}
     */
    getUsedTypesCount() {
      return StateManager.getUsedItemTypesCount();
    },

    /**
     * Получить словарь названий предметов (для UI).
     * @returns {Object}
     */
    getItemNames() {
      return { ...ITEM_NAMES };
    },

    /**
     * Получить конфигурацию эффектов предмета (при необходимости).
     * @param {string} itemType
     * @returns {Object|undefined}
     */
    getItemEffects(itemType) {
      return ITEM_EFFECTS[itemType] ? { ...ITEM_EFFECTS[itemType] } : undefined;
    }
  };
})();

export default InventoryManager;