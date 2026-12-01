/**
 * BossLootController.js
 * Controller for Diablo IV Boss Loot Tables.
 * Handles instant search, class filtering, and boss collapse state.
 */

const ITEM_ALIASES = {
  shako: 'harlequin crest',
  шако: 'harlequin crest',
  tyrael: "tyrael's might",
  тираэль: "tyrael's might",
  selig: 'melted heart of selig',
  селиг: 'melted heart of selig',
  grandfather: 'the grandfather',
  дедушка: 'the grandfather',
  дед: 'the grandfather',
  starless: 'ring of starless skies',
  doombringer: 'doombringer',
  вестник: 'doombringer',
  доумбрингер: 'doombringer',
  andariel: "andariel's visage",
  андариэль: "andariel's visage"
};

export class BossLootController {
  constructor(data, options = {}) {
    this.data = data || { bosses: [], generalPool: [], mythicPool: [], items: {}, classes: [] };
    this.lang = options.lang || 'en';
    this.container = null;

    // State
    this.searchQuery = '';
    this.selectedClass = 'all';
    this.collapsedBosses = new Set();
  }

  init(container, options = {}) {
    this.container = container;
    if (options.lang) this.lang = options.lang;
    this.bindEvents();
  }

  setLanguage(lang) {
    if (this.lang === lang) return;
    this.lang = lang;
    this.render();
  }

  setSearch(query) {
    this.searchQuery = (query || '').trim().toLowerCase();
    this.render();
  }

  setClass(classId) {
    this.selectedClass = classId || 'all';
    this.render();
  }

  toggleBossCollapse(bossId) {
    if (this.collapsedBosses.has(bossId)) {
      this.collapsedBosses.delete(bossId);
    } else {
      this.collapsedBosses.add(bossId);
    }
    this.updateBossCollapseDOM(bossId);
  }

  updateBossCollapseDOM(bossId) {
    if (!this.container) return;
    const bossCards = this.container.querySelectorAll(`[data-boss-id="${bossId}"]`);
    const isCollapsed = this.collapsedBosses.has(bossId);
    bossCards.forEach(card => {
      card.classList.toggle('sf-boss-card--collapsed', isCollapsed);
      card.classList.toggle('sf-mob-boss-card--collapsed', isCollapsed);
      const btn = card.querySelector('.sf-boss-collapse-btn');
      if (btn) btn.setAttribute('aria-expanded', String(!isCollapsed));
    });
  }

  bindEvents() {
    if (!this.container) return;

    // Search input (desktop + mobile)
    this.container.addEventListener('input', (e) => {
      if (e.target.matches('.sf-boss-search-input, .sf-mob-search-input')) {
        this.setSearch(e.target.value);
      }
    });

    // Clear search (desktop + mobile)
    this.container.addEventListener('click', (e) => {
      if (e.target.closest('.sf-boss-search-clear, .sf-mob-search-clear')) {
        const input = this.container.querySelector('.sf-boss-search-input') || this.container.querySelector('.sf-mob-search-input');
        if (input) {
          input.value = '';
          this.setSearch('');
          input.focus();
        }
      }
    });

    // Class tabs (desktop + mobile)
    this.container.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.sf-boss-class-tab, .sf-mob-class-pill');
      if (tabBtn) {
        const classId = tabBtn.getAttribute('data-class-id');
        this.setClass(classId);
      }
    });

    // Boss collapse (desktop + mobile)
    this.container.addEventListener('click', (e) => {
      const collapseBtn = e.target.closest('.sf-boss-collapse-btn');
      if (collapseBtn) {
        const bossId = collapseBtn.getAttribute('data-boss-id');
        if (bossId) this.toggleBossCollapse(bossId);
      }
    });
  }

  /**
   * Filter item by name or gamer alias
   */
  filterItem(itemName) {
    if (!this.searchQuery) return true;
    const itemData = this.data.items[itemName];
    const enName = (itemName || '').toLowerCase();
    const ruName = (itemData?.name?.ru || '').toLowerCase();

    if (enName.includes(this.searchQuery) || ruName.includes(this.searchQuery)) {
      return true;
    }

    // Check alias mapping
    const aliasedTarget = ITEM_ALIASES[this.searchQuery];
    if (aliasedTarget && enName.includes(aliasedTarget)) {
      return true;
    }

    return false;
  }

  getFilteredBosses() {
    const query = this.searchQuery;
    const selectedCls = this.selectedClass;

    return this.data.bosses.map(boss => {
      const bossNameEn = (boss.name.en || '').toLowerCase();
      const bossNameRu = (boss.name.ru || '').toLowerCase();
      const bossMatchesSearch = query ? (bossNameEn.includes(query) || bossNameRu.includes(query)) : false;

      // Filter classes & items
      const filteredDrops = {};
      let totalMatchingItems = 0;

      Object.entries(boss.drops || {}).forEach(([classKey, items]) => {
        if (selectedCls !== 'all' && classKey !== selectedCls) {
          return;
        }

        const matchedItems = items.filter(itemName => {
          if (bossMatchesSearch) return true;
          return this.filterItem(itemName);
        });

        if (matchedItems.length > 0) {
          filteredDrops[classKey] = matchedItems;
          totalMatchingItems += matchedItems.length;
        }
      });

      const isVisible = (totalMatchingItems > 0) || bossMatchesSearch;

      return {
        ...boss,
        filteredDrops,
        totalMatchingItems,
        isVisible
      };
    }).filter(b => b.isVisible);
  }

  getFilteredPool(poolArray) {
    return poolArray.filter(itemName => this.filterItem(itemName));
  }

  render() {
    if (!this.container) return;
    const event = new CustomEvent('sf-boss-loot-render', {
      detail: { controller: this }
    });
    this.container.dispatchEvent(event);
  }
}
