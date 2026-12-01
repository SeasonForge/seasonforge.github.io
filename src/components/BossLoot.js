/**
 * BossLoot.js
 * Unified Façade Dispatcher for Diablo IV Boss Loot Tables.
 * Implements SeasonForge Dual-UI architecture (.sf-desktop-only and .sf-mobile-only).
 */

import { renderBossLootDesktop } from '../desktop/components/BossLootDesktop.js';
import { renderBossLootMobile } from '../mobile/components/BossLootMobile.js';
import { BossLootController } from '../controllers/BossLootController.js';
import { getState } from '../store/state.js';

/**
 * Render the static / SSG initial dual-container HTML for Boss Loot.
 * @param {Object} data d4-boss-loot.json database
 * @param {Object} [options]
 * @returns {string} HTML string
 */
export function renderBossLoot(data, options = {}) {
  const state = getState ? getState() : {};
  const desktopHtml = renderBossLootDesktop(data, state, options);
  const mobileHtml = renderBossLootMobile(data, state, options);

  return `
    <div class="sf-boss-loot-wrapper" data-boss-loot-root>
      <div class="sf-desktop-only">
        ${desktopHtml}
      </div>
      <div class="sf-mobile-only">
        ${mobileHtml}
      </div>
    </div>
  `;
}

/**
 * Initialize client-side interactivity and bind controller.
 * @param {HTMLElement} container Root container element
 * @param {Object} data d4-boss-loot.json database
 * @param {Object} [options]
 * @returns {BossLootController}
 */
export function initBossLoot(container, data, options = {}) {
  if (!container) return null;

  const controller = new BossLootController(data, options);
  controller.init(container, options);

  const desktopContainer = container.querySelector('.sf-desktop-only');
  const mobileContainer = container.querySelector('.sf-mobile-only');

  const rerender = () => {
    const activeEl = document.activeElement;
    const isDesktopSearch = activeEl && activeEl.matches('.sf-boss-search-input');
    const isMobileSearch = activeEl && activeEl.matches('.sf-mob-search-input');
    const cursorStart = activeEl ? activeEl.selectionStart : null;
    const cursorEnd = activeEl ? activeEl.selectionEnd : null;

    const state = getState ? getState() : {};
    const currentOptions = {
      lang: controller.lang,
      searchQuery: controller.searchQuery,
      selectedClass: controller.selectedClass,
      collapsedBosses: controller.collapsedBosses
    };

    if (desktopContainer) {
      desktopContainer.innerHTML = renderBossLootDesktop(data, state, currentOptions);
    }
    if (mobileContainer) {
      mobileContainer.innerHTML = renderBossLootMobile(data, state, currentOptions);
    }

    if (isDesktopSearch) {
      const newInput = desktopContainer?.querySelector('.sf-boss-search-input');
      if (newInput) {
        newInput.focus();
        if (typeof cursorStart === 'number') newInput.setSelectionRange(cursorStart, cursorEnd);
      }
    } else if (isMobileSearch) {
      const newInput = mobileContainer?.querySelector('.sf-mob-search-input');
      if (newInput) {
        newInput.focus();
        if (typeof cursorStart === 'number') newInput.setSelectionRange(cursorStart, cursorEnd);
      }
    }
  };

  container.addEventListener('sf-boss-loot-render', () => {
    rerender();
  });

  return controller;
}
