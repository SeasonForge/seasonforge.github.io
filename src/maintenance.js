// Maintenance mode entry point.
import { getState, setLanguage } from './store/state.js';
import { initHeroParallax } from './components/HeroParallax.js';
import { initFeedback } from './components/FeedbackModal.js';
import { initPerformanceDetection } from './utils/helpers.js';

const COPY = {
  en: {
    badge: 'Paused',
    title: 'SeasonForge is temporarily unavailable',
    desc: 'The project is currently on hold and season data is not being updated. Thank you for using SeasonForge.',
    feedback: 'Feedback',
    switchLabel: 'EN',
    switchTitle: 'Переключить на русский'
  },
  ru: {
    badge: 'На паузе',
    title: 'Сайт временно не работает',
    desc: 'Проект временно поставлен на паузу, данные по сезонам сейчас не обновляются. Спасибо, что пользовались SeasonForge.',
    feedback: 'Обратная связь',
    switchLabel: 'RU',
    switchTitle: 'Switch to English'
  }
};

function resolveInitialLang() {
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  if (queryLang === 'ru' || queryLang === 'en') return queryLang;
  const saved = getState().settings?.lang;
  if (saved === 'ru' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

function applyMaintenanceCopy(lang) {
  const dict = COPY[lang] || COPY.en;
  document.documentElement.lang = lang;

  const badgeEl = document.getElementById('maintenance-badge-text');
  const titleEl = document.getElementById('maintenance-title');
  const descEl = document.getElementById('maintenance-desc');
  const fbHeaderEl = document.getElementById('lbl-feedback-btn');
  const fbCardEl = document.getElementById('maintenance-feedback-label');
  const langBtn = document.getElementById('maintenance-lang-btn');

  if (badgeEl) badgeEl.textContent = dict.badge;
  if (titleEl) titleEl.textContent = dict.title;
  if (descEl) descEl.textContent = dict.desc;
  if (fbHeaderEl) fbHeaderEl.textContent = dict.feedback;
  if (fbCardEl) fbCardEl.textContent = dict.feedback;
  if (langBtn) {
    langBtn.title = dict.switchTitle;
    const span = langBtn.querySelector('span');
    if (span) span.textContent = dict.switchLabel;
  }
}

function initMaintenance() {
  initPerformanceDetection();
  initHeroParallax();

  let currentLang = resolveInitialLang();
  setLanguage(currentLang);
  applyMaintenanceCopy(currentLang);
  initFeedback(() => 'maintenance');

  const langBtn = document.getElementById('maintenance-lang-btn');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      currentLang = currentLang === 'ru' ? 'en' : 'ru';
      setLanguage(currentLang);
      applyMaintenanceCopy(currentLang);
      initFeedback(() => 'maintenance');
    });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMaintenance);
} else {
  initMaintenance();
}
