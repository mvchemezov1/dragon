/**
 * main.js — Главный модуль игры «Вырасти дракона 2.0»
 *
 * Точка входа в приложение. Инициализирует все модули,
 * загружает сохранённое состояние, связывает кнопки интерфейса
 * с игровой логикой и запускает игровой цикл.
 *
 * Порядок инициализации:
 * 1. Загрузка и настройка UI (кэширование DOM-элементов)
 * 2. Восстановление сохранения из localStorage
 * 3. Привязка обработчиков событий
 * 4. Запуск таймера игрового времени
 * 5. Отображение туториала (при необходимости)
 * 6. Обновление визуального состояния
 */

// ========== ИМПОРТЫ МОДУЛЕЙ ==========

import StateManager from './StateManager.js';
import UIManager from './uiManager.js';
import GameLogic from './gameLogic.js';
import TimeManager from './timeManager.js';
import InventoryManager from './inventoryManager.js';
import MiniGameManager from './miniGameManager.js';
import TutorialManager from './tutorialManager.js';

// ========== ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ СТРАНИЦЫ ==========

document.addEventListener('DOMContentLoaded', () => {
  // --- 1. Инициализация UI (кэширование элементов) ---
  UIManager.init();

  // --- 2. Инициализация туториала (привязка кнопок) ---
  TutorialManager.init();

  // --- 3. Загрузка сохранённого состояния ---
  const loaded = StateManager.loadState();

  // Если не удалось загрузить сохранение — создаётся новое состояние по умолчанию.
  // Для новой игры устанавливаем случайный характер, если он не задан.
  if (!loaded || !StateManager.getState().personality) {
    const personalities = ['lazy', 'active', 'moody'];
    const randomPersonality = personalities[Math.floor(Math.random() * personalities.length)];
    StateManager.updateState({ personality: randomPersonality });
  }

  // --- 4. Первичное обновление UI на основе загруженного состояния ---
  UIManager.updateStats(StateManager.getState());

  // Если дракон мёртв или игра была завершена победой — показываем соответствующее окно
  if (StateManager.isDead()) {
    // Текст сообщения уже задан в HTML по умолчанию
    UIManager.showModal('death');
  } else if (StateManager.isGameEnded()) {
    // При загрузке победного сохранения показываем заглушку с предложением начать заново
    const victoryDetails = document.getElementById('victoryDetails');
    if (victoryDetails) {
      victoryDetails.innerHTML = `<p>Поздравляем! Ваш дракон завершил путь.</p><p>Очки победы уже подсчитаны. Начните новую игру!</p>`;
    }
    UIManager.showModal('victory');
  }

  // --- 5. Привязка обработчиков кнопок действий ---

  // Кормление
  document.getElementById('feedBtn').addEventListener('click', () => GameLogic.feed());

  // Игра
  document.getElementById('playBtn').addEventListener('click', () => GameLogic.play());

  // Лечение
  document.getElementById('healBtn').addEventListener('click', () => GameLogic.heal());

  // Ежедневный бонус
  document.getElementById('dailyBtn').addEventListener('click', () => GameLogic.dailyBonus());

  // Сброс игры
  document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('Сбросить игру и начать новую?')) {
      GameLogic.resetGame();
      // Синхронизируем скорость таймера с положением ползунка
      const speed = parseInt(document.getElementById('speedSlider').value);
      TimeManager.setSpeed(speed);
    }
  });

  // Открытие окна эволюции
  document.getElementById('evolveBtn').addEventListener('click', () => {
    UIManager.showModal('evolve');
  });

  // Кнопка «Завершить путь» (победа)
  document.getElementById('victoryBtn').addEventListener('click', () => {
    GameLogic.performVictory();
  });

  // Кнопка помощи (туториал)
  document.getElementById('helpButton').addEventListener('click', () => {
    TutorialManager.show();
  });

  // Погладить дракона (+1 счастье)
  document.getElementById('dragonImage').addEventListener('click', () => {
    if (!StateManager.isGameEnded()) {
      StateManager.modifyStats({ happiness: 1 });
      UIManager.updateStats(StateManager.getState());
    }
  });

  // Открытие инвентаря
  document.getElementById('inventoryBtn').addEventListener('click', () => {
    if (StateManager.isGameEnded()) {
      UIManager.showMessage('Игра завершена. Инвентарь недоступен.', true);
      return;
    }
    UIManager.renderInventory(InventoryManager.getInventory());
    UIManager.showModal('inventory');
  });

  // Использование предмета в инвентаре (делегирование)
  document.getElementById('inventoryItems').addEventListener('click', (e) => {
    const card = e.target.closest('.item-card');
    if (!card) return;
    const itemType = card.dataset.item;
    if (!itemType) return;

    const result = InventoryManager.useItem(itemType);
    UIManager.showMessage(result.message, !result.success);
    if (result.success) {
      // Обновляем инвентарь и статистики
      UIManager.renderInventory(InventoryManager.getInventory());
      UIManager.updateStats(StateManager.getState());
      // Проверяем остальные достижения (Заботливый, Долгожитель)
      GameLogic.checkAchievements();
    }
  });

  // Открытие мини-игры
  document.getElementById('miniGameBtn').addEventListener('click', () => {
    if (StateManager.isGameEnded()) {
      UIManager.showMessage('Игра завершена. Мини-игра недоступна.', true);
      return;
    }
    UIManager.showModal('miniGame');
  });

  // Запуск мини-игры (кнопка внутри модального окна)
  document.getElementById('startMiniGameBtn').addEventListener('click', () => {
    MiniGameManager.start();
  });

  // Выбор стихии (эволюция)
  document.getElementById('evolveFire').addEventListener('click', () => GameLogic.evolve('fire'));
  document.getElementById('evolveIce').addEventListener('click', () => GameLogic.evolve('ice'));
  document.getElementById('evolveMagic').addEventListener('click', () => GameLogic.evolve('magic'));

  // --- 6. Обработчики закрытия модальных окон (крестики) ---
  document.querySelectorAll('.modal .close').forEach(closeBtn => {
    closeBtn.addEventListener('click', () => {
      // Если мини-игра активна, принудительно завершаем её без награды
      if (MiniGameManager.isActive()) {
        MiniGameManager.forceStop();
      }
      UIManager.hideAllModals();
    });
  });

  // Кнопки сброса после смерти/победы
  document.getElementById('resetAfterDeath').addEventListener('click', () => {
    UIManager.hideAllModals();
    GameLogic.resetGame();
    const speed = parseInt(document.getElementById('speedSlider').value);
    TimeManager.setSpeed(speed);
  });

  document.getElementById('resetAfterVictory').addEventListener('click', () => {
    UIManager.hideAllModals();
    GameLogic.resetGame();
    const speed = parseInt(document.getElementById('speedSlider').value);
    TimeManager.setSpeed(speed);
  });

  // Закрывающие кнопки туториала (уже привязаны в TutorialManager, но продублировать безопасно)
  // Специфичная кнопка "Понятно!" — через TutorialManager уже обработана

  // --- 7. Настройка слайдера скорости ---
  const speedSlider = document.getElementById('speedSlider');
  speedSlider.addEventListener('input', (e) => {
    const speed = parseInt(e.target.value);
    TimeManager.setSpeed(speed);
  });

  // --- 8. Запуск игрового таймера с начальной скоростью ---
  TimeManager.start(parseInt(speedSlider.value));

  // --- 9. Автоматический показ обучения, если ещё не просмотрено ---
  TutorialManager.checkAndShowIfNeeded();

  // --- 10. Финальное обновление UI (на случай, если что-то не отобразилось) ---
  UIManager.updateStats(StateManager.getState());
});