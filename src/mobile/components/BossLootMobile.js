/**
 * BossLootMobile.js
 * Isolated mobile component for Diablo IV Boss Loot Tables.
 * Strictly adheres to SeasonForge Mobile ergonomics, Plus Jakarta Sans, and SVG icons.
 */

import { escapeHtml, escapeAttr } from '../../utils/helpers.js';
import { getIconSvg } from '../../utils/icons.js';
import { t } from '../../i18n/index.js';

const CLASS_COLORS = {
  barbarian: '#e05e38',
  druid: '#eab308',
  necromancer: '#10b981',
  rogue: '#8b5cf6',
  sorcerer: '#06b6d4',
  spiritborn: '#14b8a6',
  paladin: '#3b82f6',
  warlock: '#d946ef',
  all: '#a855f7'
};

export function renderBossLootMobile(data, state = {}, options = {}) {
  const lang = options.lang || state.settings?.lang || 'en';
  const searchQuery = (options.searchQuery || '').trim().toLowerCase();
  const selectedClass = options.selectedClass || 'all';
  const collapsedBosses = options.collapsedBosses || new Set();

  const classes = data.classes || [];
  const bosses = data.bosses || [];
  const generalPool = data.generalPool || [];
  const mythicPool = data.mythicPool || [];
  const itemRegistry = data.items || {};

  // Clean item badge without checklist clutter
  const renderItemChip = (itemName, isMythic = false) => {
    const itemInfo = itemRegistry[itemName] || {};
    const displayName = (lang === 'ru' && itemInfo.name?.ru) ? itemInfo.name.ru : itemName;
    const isMythicItem = isMythic || itemInfo.rarity === 'mythic';
    const rarityClass = isMythicItem ? 'sf-mob-chip--mythic' : 'sf-mob-chip--unique';

    return `
      <li class="sf-mob-chip-cell">
        <div class="sf-mob-chip ${rarityClass}">
          <span class="sf-mob-chip-icon">
            ${isMythicItem ? getIconSvg('sparkles', { size: 14 }) : getIconSvg('tag', { size: 12 })}
          </span>
          <span class="sf-mob-chip-label">${escapeHtml(displayName)}</span>
        </div>
      </li>
    `;
  };

  // Helper to check if item matches search
  const matchesSearch = (itemName) => {
    if (!searchQuery) return true;
    const itemInfo = itemRegistry[itemName];
    const enName = (itemName || '').toLowerCase();
    const ruName = (itemInfo?.name?.ru || '').toLowerCase();
    return enName.includes(searchQuery) || ruName.includes(searchQuery);
  };

  // Browse Mode
  let visibleBossCount = 0;
  const bossCardsHtml = bosses.map(boss => {
    const isCollapsed = collapsedBosses.has(boss.id);
    const bossName = boss.name[lang] || boss.name.en;
    const bossElem = boss.element[lang] || boss.element.en;
    const bossLoc = boss.location[lang] || boss.location.en;
    const bossMats = boss.summonMats[lang] || boss.summonMats.en;

    const bossMatchesSearch = searchQuery ? (bossName.toLowerCase().includes(searchQuery) || boss.id.includes(searchQuery)) : false;

    // Filter classes
    const classSectionsHtml = [];
    let bossTotalItems = 0;

    Object.entries(boss.drops || {}).forEach(([classKey, items]) => {
      if (selectedClass !== 'all' && classKey !== selectedClass) return;

      const filteredItems = items.filter(it => bossMatchesSearch || matchesSearch(it));
      if (filteredItems.length === 0) return;

      bossTotalItems += filteredItems.length;
      const classMeta = classes.find(c => c.id === classKey);
      const classTitle = classMeta ? (classMeta.name[lang] || classMeta.name.en) : classKey;
      const classColor = CLASS_COLORS[classKey] || '#6366f1';

      classSectionsHtml.push(`
        <div class="sf-mob-class-group" style="--mob-cls-color: ${classColor};">
          <div class="sf-mob-class-header">
            <span class="sf-mob-class-dot"></span>
            <span>${escapeHtml(classTitle)}</span>
          </div>
          <ul class="sf-mob-chips-list">
            ${filteredItems.map(it => renderItemChip(it)).join('')}
          </ul>
        </div>
      `);
    });

    if (bossTotalItems === 0 && !bossMatchesSearch) return '';

    visibleBossCount++;

    return `
      <div class="sf-mob-boss-card ${isCollapsed ? 'sf-mob-boss-card--collapsed' : ''}" data-boss-id="${escapeAttr(boss.id)}" id="mob-boss-${escapeAttr(boss.id)}">
        <div class="sf-mob-boss-header sf-boss-collapse-btn" data-boss-id="${escapeAttr(boss.id)}" role="button" tabindex="0" aria-expanded="${!isCollapsed}">
          <div class="sf-mob-boss-info">
            <div class="sf-mob-boss-row">
              <h3 class="sf-mob-boss-name">${escapeHtml(bossName)}</h3>
              <span class="sf-mob-elem-tag">${escapeHtml(bossElem)}</span>
            </div>
            <div class="sf-mob-boss-submeta">
              <span>${getIconSvg('compass', { size: 11 })} ${escapeHtml(bossLoc)}</span>
              <span>·</span>
              <span class="sf-mob-mats-text">${getIconSvg('key', { size: 11 })} ${escapeHtml(bossMats)}</span>
            </div>
          </div>
          <div class="sf-mob-chev-box">
            ${getIconSvg('chevron-down', { size: 18, class: 'sf-mob-chev' })}
          </div>
        </div>

        <div class="sf-mob-boss-body">
          ${classSectionsHtml.join('')}
        </div>
      </div>
    `;
  }).join('');

  // Mythics
  const filteredMythics = mythicPool.filter(it => matchesSearch(it));
  const showMythics = filteredMythics.length > 0;
  const mythicSectionHtml = showMythics ? `
    <div class="sf-mob-boss-card sf-mob-boss-card--mythic" id="mob-mythic-uniques">
      <div class="sf-mob-boss-header">
        <div class="sf-mob-boss-info">
          <h3 class="sf-mob-boss-name sf-mob-boss-name--mythic">
            ${getIconSvg('sparkles', { size: 15 })} <span>${escapeHtml(t('bossLoot.mythicPool'))}</span>
          </h3>
          <span class="sf-mob-boss-submeta">${escapeHtml(t('bossLoot.mythicPoolDesc'))}</span>
        </div>
      </div>
      <div class="sf-mob-boss-body">
        <ul class="sf-mob-chips-list">
          ${filteredMythics.map(it => renderItemChip(it, true)).join('')}
        </ul>
      </div>
    </div>
  ` : '';

  // General Pool
  const filteredGenerals = generalPool.filter(it => matchesSearch(it));
  const showGenerals = selectedClass === 'all' && filteredGenerals.length > 0;
  const generalSectionHtml = showGenerals ? `
    <div class="sf-mob-boss-card" id="mob-general-pool">
      <div class="sf-mob-boss-header">
        <div class="sf-mob-boss-info">
          <h3 class="sf-mob-boss-name">
            ${getIconSvg('layers', { size: 15 })} <span>${escapeHtml(t('bossLoot.generalPool'))}</span>
          </h3>
          <span class="sf-mob-boss-submeta">${escapeHtml(t('bossLoot.generalPoolDesc'))}</span>
        </div>
      </div>
      <div class="sf-mob-boss-body">
        <ul class="sf-mob-chips-list">
          ${filteredGenerals.map(it => renderItemChip(it)).join('')}
        </ul>
      </div>
    </div>
  ` : '';

  const emptyTitle = lang === 'ru' ? 'Ничего не найдено' : 'No items found';
  const emptyDesc = lang === 'ru' ? 'Попробуйте изменить поисковый запрос.' : 'Try adjusting your search query.';

  const browseContent = `
    <div class="sf-mob-cards-list">
      ${mythicSectionHtml}
      ${generalSectionHtml}
      ${bossCardsHtml}
      ${visibleBossCount === 0 && !showMythics && !showGenerals ? `
        <div class="sf-mob-empty">
          <div class="sf-mob-empty__icon">${getIconSvg('search', { size: 32 })}</div>
          <h3 class="sf-mob-empty__title">${escapeHtml(emptyTitle)}</h3>
          <p class="sf-mob-empty__desc">${escapeHtml(emptyDesc)}</p>
        </div>
      ` : ''}
    </div>
  `;

  return renderMobileShell({
    lang,
    classes,
    selectedClass,
    searchQuery,
    contentHtml: browseContent
  });
}

function renderMobileShell({ lang, classes, selectedClass, searchQuery, contentHtml }) {
  return `
    <div class="sf-boss-loot-mobile">
      <!-- Mobile Hero Bar -->
      <div class="sf-mob-hero">
        <div class="sf-mob-hero__title-row">
          <span class="sf-mob-badge">${getIconSvg('swords', { size: 12 })} D4 Database</span>
          <h1 class="sf-mob-title">${escapeHtml(t('bossLoot.title'))}</h1>
        </div>
      </div>

      <!-- Sticky Mobile Controls -->
      <div class="sf-mob-sticky-top">
        <!-- Search bar -->
        <div class="sf-mob-search-row">
          <div class="sf-mob-search-box">
            <span class="sf-mob-search-icon">${getIconSvg('search', { size: 15 })}</span>
            <input type="text" class="sf-boss-search-input sf-mob-search-input" value="${escapeAttr(searchQuery)}" placeholder="${escapeAttr(t('bossLoot.searchPlaceholder'))}" aria-label="Search" />
            ${searchQuery ? `
              <button type="button" class="sf-boss-search-clear sf-mob-search-clear" aria-label="Clear">
                ${getIconSvg('close', { size: 13 })}
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Class Horizontal Scroller -->
        <div class="sf-mob-class-scroller">
          <div class="sf-mob-class-track">
            ${classes.map(cls => {
              const isActive = selectedClass === cls.id;
              const title = cls.name[lang] || cls.name.en;
              const color = CLASS_COLORS[cls.id] || '#6366f1';
              return `
                <button type="button" class="sf-mob-class-pill sf-boss-class-tab ${isActive ? 'sf-mob-class-pill--active' : ''}" data-class-id="${escapeAttr(cls.id)}" style="--cls-color: ${color};">
                  <span class="sf-mob-class-dot"></span>
                  <span>${escapeHtml(title)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Main Mobile Content -->
      <main class="sf-mob-main">
        ${contentHtml}
      </main>
    </div>
  `;
}
