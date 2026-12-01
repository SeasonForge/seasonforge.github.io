/**
 * d4-boss-loot-page.js
 * Client-side orchestrator for the Diablo IV Boss Loot Tables tool.
 */

import { getState, setLanguage } from './store/state.js';
import { t } from './i18n/index.js';
import { renderLangSwitcher as renderLangSwitcherComponent } from './components/LangSwitcher.js';
import { Header } from './components/Header.js';
import { ModalManager } from './components/ModalManager.js';
import { MobileNav } from './components/MobileNav.js';
import { initHeroParallax } from './components/HeroParallax.js';
import { initBossLoot } from './components/BossLoot.js';

let bossLootController = null;

function renderLangSwitcher() {
  const state = getState();
  renderLangSwitcherComponent('lang-switcher', state.settings.lang, (selected) => {
    setLanguage(selected);
    updatePageLanguage(selected);
  });
}

function updatePageLanguage(lang) {
  // Update header and navigation
  Header.update({ lang });
  
  const appHeaderSubtitle = document.getElementById('app-header-subtitle');
  if (appHeaderSubtitle) appHeaderSubtitle.textContent = t('header.subtitle');
  const lblLastUpdated = document.getElementById('lbl-last-updated');
  if (lblLastUpdated) lblLastUpdated.textContent = t('header.lastUpdated');
  const lblStatusCheck = document.getElementById('lbl-status-check');
  if (lblStatusCheck) lblStatusCheck.innerHTML = `<span class="status-dot"></span> ${t('header.statusCheck')}`;
  const lblFooterCopy = document.getElementById('lbl-footer-copy');
  if (lblFooterCopy) lblFooterCopy.textContent = t('footer.copy') || `© 2026 SeasonForge. ${t('header.subtitle')}`;

  const breadHome = document.getElementById('breadcrumbs-home');
  if (breadHome) breadHome.textContent = t('breadcrumbs.home');
  const breadGames = document.getElementById('breadcrumbs-games');
  if (breadGames) breadGames.textContent = t('breadcrumbs.games');

  // Update controller
  if (bossLootController) {
    bossLootController.setLanguage(lang);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const state = getState();
  const activeLang = state.settings?.lang || 'en';

  // 1. Initialize global layout components
  const basePath = '../../../';
  ModalManager.initAll();
  MobileNav.init({ basePath });
  Header.update({ lang: activeLang });
  initHeroParallax();
  renderLangSwitcher();

  // 2. Initialize Boss Loot tool
  const container = document.getElementById('boss-loot-container');
  const dataEl = document.getElementById('boss-loot-data');
  if (container && dataEl) {
    try {
      const data = JSON.parse(dataEl.textContent);
      bossLootController = initBossLoot(container, data, { lang: activeLang });
    } catch (e) {
      console.error('[BossLoot] Failed to parse embedded loot data:', e);
    }
  }
});
