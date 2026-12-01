/**
 * BossLootDesktop.js
 * Isolated desktop component for Diablo IV Boss Loot Tables.
 * Strictly follows SeasonForge typography (Plus Jakarta Sans) and SVG icon rules.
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

export function renderBossLootDesktop(data, state = {}, options = {}) {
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
    const rarityClass = isMythicItem ? 'sf-boss-chip--mythic' : 'sf-boss-chip--unique';

    return `
      <li class="sf-boss-chip-cell">
        <div class="sf-boss-chip ${rarityClass}">
          <span class="sf-boss-chip-icon">
            ${isMythicItem ? getIconSvg('sparkles', { size: 13 }) : getIconSvg('tag', { size: 12 })}
          </span>
          <span class="sf-boss-chip-label">${escapeHtml(displayName)}</span>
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

  // Render Browse View
  let visibleBossesCount = 0;
  const bossCardsHtml = bosses.map(boss => {
    const isCollapsed = collapsedBosses.has(boss.id);
    const bossName = boss.name[lang] || boss.name.en;
    const bossElem = boss.element[lang] || boss.element.en;
    const bossLoc = boss.location[lang] || boss.location.en;
    const bossMats = boss.summonMats[lang] || boss.summonMats.en;
    const bossTrophy = boss.trophy?.[lang] || boss.trophy?.en;
    const bossNote = boss.note?.[lang] || boss.note?.en;

    const bossMatchesSearch = searchQuery ? (bossName.toLowerCase().includes(searchQuery) || boss.id.includes(searchQuery)) : false;

    // Filter classes
    const classColsHtml = [];
    let bossTotalItems = 0;

    Object.entries(boss.drops || {}).forEach(([classKey, items]) => {
      if (selectedClass !== 'all' && classKey !== selectedClass) return;

      const filteredItems = items.filter(it => bossMatchesSearch || matchesSearch(it));
      if (filteredItems.length === 0) return;

      bossTotalItems += filteredItems.length;
      const classMeta = classes.find(c => c.id === classKey);
      const classTitle = classMeta ? (classMeta.name[lang] || classMeta.name.en) : classKey;
      const classColor = CLASS_COLORS[classKey] || '#6366f1';

      classColsHtml.push(`
        <div class="sf-boss-class-col" style="--class-theme-color: ${classColor};">
          <div class="sf-boss-class-header">
            <span class="sf-boss-class-header__dot"></span>
            <span>${escapeHtml(classTitle)}</span>
          </div>
          <ul class="sf-boss-class-items">
            ${filteredItems.map(it => renderItemChip(it)).join('')}
          </ul>
        </div>
      `);
    });

    if (bossTotalItems === 0 && !bossMatchesSearch) {
      return '';
    }

    visibleBossesCount++;

    return `
      <section class="sf-boss-card ${isCollapsed ? 'sf-boss-card--collapsed' : ''}" data-boss-id="${escapeAttr(boss.id)}" id="boss-${escapeAttr(boss.id)}">
        <div class="sf-boss-card__header">
          <div class="sf-boss-card__title-box">
            <div class="sf-boss-card__name-row">
              <h3 class="sf-boss-card__name">${escapeHtml(bossName)}</h3>
              <span class="sf-boss-card__element">${escapeHtml(bossElem)}</span>
            </div>
            <div class="sf-boss-card__meta-row">
              <span class="sf-boss-card__meta-tag sf-boss-card__meta-tag--location">
                ${getIconSvg('compass', { size: 12 })} ${escapeHtml(bossLoc)}
              </span>
              <span class="sf-boss-card__meta-sep">·</span>
              <span class="sf-boss-card__meta-tag sf-boss-card__meta-tag--mats">
                ${getIconSvg('key', { size: 12 })} ${escapeHtml(bossMats)}
              </span>
              ${bossTrophy ? `
                <span class="sf-boss-card__meta-sep">·</span>
                <span class="sf-boss-card__meta-tag sf-boss-card__meta-tag--trophy">
                  ${getIconSvg('trophy', { size: 12 })} ${escapeHtml(bossTrophy)}
                </span>
              ` : ''}
            </div>
          </div>
          <button type="button" class="sf-boss-collapse-btn" data-boss-id="${escapeAttr(boss.id)}" aria-expanded="${!isCollapsed}" aria-label="Toggle section">
            ${getIconSvg('chevron-down', { size: 18, class: 'sf-boss-collapse-chev' })}
          </button>
        </div>

        ${bossNote ? `
          <div class="sf-boss-card__alert">
            <span class="sf-boss-card__alert-icon">${getIconSvg('info', { size: 14 })}</span>
            <span class="sf-boss-card__alert-text">${escapeHtml(bossNote)}</span>
          </div>
        ` : ''}

        <div class="sf-boss-card__body">
          <div class="sf-boss-class-grid">
            ${classColsHtml.join('')}
          </div>
        </div>
      </section>
    `;
  }).join('');

  // Mythic Uniques Section
  const filteredMythics = mythicPool.filter(it => matchesSearch(it));
  const showMythics = filteredMythics.length > 0;
  const mythicSectionHtml = showMythics ? `
    <section class="sf-boss-card sf-boss-card--mythic" id="boss-mythic-uniques">
      <div class="sf-boss-card__header">
        <div class="sf-boss-card__title-box">
          <div class="sf-boss-card__name-row">
            <h3 class="sf-boss-card__name sf-boss-card__name--mythic">
              ${getIconSvg('sparkles', { size: 18 })} <span>${escapeHtml(t('bossLoot.mythicPool'))}</span>
            </h3>
            <span class="sf-boss-card__element sf-boss-card__element--mythic">Torment Exclusive</span>
          </div>
          <div class="sf-boss-card__meta-row">
            <span class="sf-boss-card__meta-tag">${escapeHtml(t('bossLoot.mythicPoolDesc'))}</span>
          </div>
        </div>
      </div>
      <div class="sf-boss-card__body">
        <ul class="sf-boss-chip-grid sf-boss-chip-grid--mythic">
          ${filteredMythics.map(it => renderItemChip(it, true)).join('')}
        </ul>
      </div>
    </section>
  ` : '';

  // General Pool Section
  const filteredGenerals = generalPool.filter(it => matchesSearch(it));
  const showGenerals = selectedClass === 'all' && filteredGenerals.length > 0;
  const generalSectionHtml = showGenerals ? `
    <section class="sf-boss-card sf-boss-card--general" id="boss-general-pool">
      <div class="sf-boss-card__header">
        <div class="sf-boss-card__title-box">
          <div class="sf-boss-card__name-row">
            <h3 class="sf-boss-card__name">
              ${getIconSvg('layers', { size: 18 })} ${escapeHtml(t('bossLoot.generalPool'))}
            </h3>
            <span class="sf-boss-card__element">Global Drop</span>
          </div>
          <div class="sf-boss-card__meta-row">
            <span class="sf-boss-card__meta-tag">${escapeHtml(t('bossLoot.generalPoolDesc'))}</span>
          </div>
        </div>
      </div>
      <div class="sf-boss-card__body">
        <ul class="sf-boss-chip-grid">
          ${filteredGenerals.map(it => renderItemChip(it)).join('')}
        </ul>
      </div>
    </section>
  ` : '';

  // Quick Anchor Bar
  const jumpLabel = lang === 'ru' ? 'Переход:' : 'Jump:';
  const anchorRailHtml = `
    <nav class="sf-boss-anchor-rail" aria-label="Boss quick jump">
      <span class="sf-boss-anchor-rail__label">${getIconSvg('crosshair', { size: 12 })} ${jumpLabel}</span>
      <div class="sf-boss-anchor-rail__track">
        <a href="#boss-mythic-uniques" class="sf-boss-anchor-link sf-boss-anchor-link--mythic">Mythics</a>
        <a href="#boss-general-pool" class="sf-boss-anchor-link">General</a>
        ${bosses.map(b => `
          <a href="#boss-${escapeAttr(b.id)}" class="sf-boss-anchor-link">${escapeHtml(b.name[lang] || b.name.en)}</a>
        `).join('')}
      </div>
    </nav>
  `;

  const emptyTitle = lang === 'ru' ? 'Ничего не найдено' : 'No items found';
  const emptyDesc = lang === 'ru' ? 'Попробуйте изменить поисковый запрос или переключить класс.' : 'Try adjusting your search query or selecting a different class.';

  const browseContent = `
    ${anchorRailHtml}
    <div class="sf-boss-cards-container">
      ${mythicSectionHtml}
      ${generalSectionHtml}
      ${bossCardsHtml}
      ${visibleBossesCount === 0 && !showMythics && !showGenerals ? `
        <div class="sf-boss-empty-state">
          <div class="sf-boss-empty-state__icon">${getIconSvg('search', { size: 36 })}</div>
          <h3 class="sf-boss-empty-state__title">${escapeHtml(emptyTitle)}</h3>
          <p class="sf-boss-empty-state__desc">${escapeHtml(emptyDesc)}</p>
        </div>
      ` : ''}
    </div>
  `;

  return renderDesktopShell({
    lang,
    classes,
    selectedClass,
    searchQuery,
    contentHtml: browseContent
  });
}

function renderDesktopShell({ lang, classes, selectedClass, searchQuery, contentHtml }) {
  const bossesCountLabel = lang === 'ru' ? 'Боссов логова' : 'Lair Bosses';
  const itemsCountLabel = lang === 'ru' ? 'Уникальных предметов' : 'Uniques & Mythics';

  return `
    <div class="sf-boss-loot-desktop">
      <!-- Hero Header -->
      <header class="sf-boss-header">
        <div class="sf-boss-header__content">
          <div class="sf-boss-header__badge">
            ${getIconSvg('swords', { size: 14 })}
            <span>Diablo IV Boss Loot Database</span>
          </div>
          <h1 class="sf-boss-header__title">${escapeHtml(t('bossLoot.title'))}</h1>
          <p class="sf-boss-header__subtitle">${escapeHtml(t('bossLoot.subtitle'))}</p>
        </div>
        <div class="sf-boss-header__stats">
          <div class="sf-boss-stat-item">
            <span class="sf-boss-stat-item__value">12</span>
            <span class="sf-boss-stat-item__label">${escapeHtml(bossesCountLabel)}</span>
          </div>
          <div class="sf-boss-stat-item">
            <span class="sf-boss-stat-item__value">278</span>
            <span class="sf-boss-stat-item__label">${escapeHtml(itemsCountLabel)}</span>
          </div>
        </div>
      </header>

      <!-- Sticky Control Toolbar -->
      <div class="sf-boss-toolbar-sticky">
        <div class="sf-boss-toolbar">
          <!-- Search box -->
          <div class="sf-boss-search-box">
            <span class="sf-boss-search-icon">${getIconSvg('search', { size: 16 })}</span>
            <input type="text" class="sf-boss-search-input" value="${escapeAttr(searchQuery)}" placeholder="${escapeAttr(t('bossLoot.searchPlaceholder'))}" aria-label="Search" />
            ${searchQuery ? `
              <button type="button" class="sf-boss-search-clear" aria-label="Clear search">
                ${getIconSvg('close', { size: 14 })}
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Class Filter Bar -->
        <div class="sf-boss-class-bar">
          <div class="sf-boss-class-bar__scroll">
            ${classes.map(cls => {
              const isActive = selectedClass === cls.id;
              const title = cls.name[lang] || cls.name.en;
              const color = CLASS_COLORS[cls.id] || '#6366f1';
              return `
                <button type="button" class="sf-boss-class-tab ${isActive ? 'sf-boss-class-tab--active' : ''}" data-class-id="${escapeAttr(cls.id)}" style="--cls-color: ${color};">
                  <span class="sf-boss-class-tab__dot"></span>
                  <span class="sf-boss-class-tab__label">${escapeHtml(title)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Main Body Content -->
      <main class="sf-boss-main">
        ${contentHtml}
      </main>
    </div>
  `;
}
