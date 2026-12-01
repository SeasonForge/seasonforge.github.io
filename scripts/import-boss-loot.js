import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Common Russian translations for popular D4 Uniques & Mythics to support bilingual search
const RU_ITEM_NAMES = {
  // Mythic Uniques
  "Andariel's Visage": "Лик Андариэль",
  "Ahavarion, Spear of Lycander": "Ахаварион, Копье Ликандер",
  "Doombringer": "Вестник рока",
  "Harlequin Crest": "Шлем Арлекина (Шако)",
  "Melted Heart of Selig": "Расплавленное сердце Селига",
  "Ring of Starless Skies": "Кольцо звездной выси",
  "The Grandfather": "Дедушка (The Grandfather)",
  "Tyrael's Might": "Мощь Тираэля",
  "Nesekem, The Herald": "Несекем, Глашатай",
  "Heir of Perdition": "Наследник погибели",
  "Shroud of False Death": "Саван ложной смерти",

  // General & Popular Uniques
  "Azurewrath": "Лазурный ярость",
  "Banished Lord's Talisman": "Талисман изгнанного лорда",
  "Blood-Mad Idol": "Идол безумия крови",
  "Crown of Lucion": "Корона Луциона",
  "Endurant Faith": "Стойкая вера",
  "Fists of Fate": "Кулаки судьбы",
  "Flickerstep": "Мерцающий шаг",
  "Frostburn": "Морозные ожоги",
  "Godslayer Crown": "Корона Богоубийцы",
  "Locran's Talisman": "Талисман Локрана",
  "Mother's Embrace": "Объятия Матери",
  "Paingorger's Gauntlets": "Рукавицы терзателя",
  "Penitent Greaves": "Поножи кающегося",
  "Rakanoth's Wake": "След Раканота",
  "Razorplate": "Бронепластина",
  "Shard of Verathiel": "Осколок Вератиэль",
  "Soulbrand": "Клеймо души",
  "Tassets of the Dawning Sky": "Набедренники рассветного неба",
  "Temerity": "Дерзость (Temerity)",
  "The Butcher's Cleaver": "Тесак Мясника",
  "Tibault's Will": "Воля Тибо",
  "X'Fal's Corroded Signet": "Разъеденный перстень Икс'Фала",
  "Yen's Blessing": "Благословение Йен"
};

function decodeEntities(str) {
  if (!str) return '';
  return str
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function scrapeAndBuildLootJson() {
  console.log('[Import] Fetching InfinityBuilds loot tables (EN & RU)...');
  const [htmlEn, htmlRu] = await Promise.all([
    fetch('https://tools.infinitybuilds.gg/en/database/boss-loot-tables').then(r => r.text()),
    fetch('https://tools.infinitybuilds.gg/ru/database/boss-loot-tables').then(r => r.text())
  ]);

  function extractGeneralPool(html) {
    const idx = html.indexOf('General Unique Pool');
    if (idx === -1) return [];
    const endIdx = html.indexOf('<div class="boss-section-headtext">', idx);
    const slice = endIdx !== -1 ? html.slice(idx, endIdx) : html.slice(idx);
    const items = [];
    const re = /<span class="boss-chip-label">([^<]+)<\/span>/g;
    let m;
    while ((m = re.exec(slice)) !== null) {
      items.push(decodeEntities(m[1]));
    }
    return items;
  }

  function extractMythicPool(html) {
    const idx = html.indexOf('boss-pool-title-mythic');
    if (idx === -1) return [];
    const slice = html.slice(idx);
    const items = [];
    const re = /<button[^>]*id="chip-mythic-[^"]*"[^>]*><span class="boss-chip-label">([^<]+)<\/span>(?:<span class="boss-mythic-classes">([^<]+)<\/span>)?/g;
    let m;
    while ((m = re.exec(slice)) !== null) {
      items.push({
        name: decodeEntities(m[1]),
        classes: m[2] ? decodeEntities(m[2]) : 'All'
      });
    }
    return items;
  }

  function parseBosses(html) {
    const bosses = [];
    const parts = html.split('<div class="boss-section-headtext">');
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      const nameMatch = part.match(/<h2 class="boss-card-name">([^<]+)<\/h2>/);
      if (!nameMatch) continue;
      const rawName = decodeEntities(nameMatch[1]);

      const elementMatch = part.match(/<span class="boss-card-element"[^>]*>([^<]+)<\/span>/);
      const element = elementMatch ? decodeEntities(elementMatch[1]) : '';

      const metaTags = [];
      const metaRe = /<span class="boss-card-meta-tag[^"]*">([^<]+)<\/span>/g;
      let mm;
      while ((mm = metaRe.exec(part)) !== null) {
        metaTags.push(decodeEntities(mm[1]));
      }

      // Check alert note (e.g. Belial)
      const alertMatch = part.match(/<span class="boss-card-alert-text">([^<]+)<\/span>/);
      const alertNote = alertMatch ? decodeEntities(alertMatch[1]) : '';

      // Parse classes
      const classesData = {};
      const classCols = part.split('<div class="boss-class-col"');
      for (let c = 1; c < classCols.length; c++) {
        const col = classCols[c];
        const classHeaderMatch = col.match(/<div class="boss-class-header">([^<]+)<\/div>/);
        if (!classHeaderMatch) continue;
        const className = decodeEntities(classHeaderMatch[1]);
        const classKey = className.toLowerCase().replace(/[^a-z0-9]/g, '');

        const items = [];
        const itemChipRe = /<span class="boss-chip-label">([^<]+)<\/span>/g;
        let im;
        while ((im = itemChipRe.exec(col)) !== null) {
          items.push(decodeEntities(im[1]));
        }
        if (items.length > 0) {
          classesData[classKey] = items;
        }
      }

      bosses.push({
        rawName,
        element,
        metaTags,
        alertNote,
        classes: classesData
      });
    }
    return bosses;
  }

  const generalPoolEn = extractGeneralPool(htmlEn);
  const mythicPoolEn = extractMythicPool(htmlEn);
  const bossesEn = parseBosses(htmlEn);
  const bossesRu = parseBosses(htmlRu);

  console.log(`General Uniques: ${generalPoolEn.length}`);
  console.log(`Mythic Uniques: ${mythicPoolEn.length}`);
  console.log(`Bosses: ${bossesEn.length}`);

  // Merge EN and RU into unified bilingual bosses
  const mergedBosses = bossesEn.map((en, index) => {
    const ru = bossesRu[index] || {};
    const id = slugify(en.rawName);

    // Extract location, materials, trophy from metaTags
    // Typically: [0] = Location, [1] = Materials key, [2] = Trophy
    const locationEn = en.metaTags[0] || '';
    const locationRu = ru.metaTags?.[0] || locationEn;

    const matsEn = en.metaTags[1] || '';
    const matsRu = ru.metaTags?.[1] || matsEn;

    const trophyEn = en.metaTags[2] || '';
    const trophyRu = ru.metaTags?.[2] || trophyEn;

    return {
      id,
      name: {
        en: en.rawName,
        ru: ru.rawName || en.rawName
      },
      element: {
        en: en.element,
        ru: ru.element || en.element
      },
      location: {
        en: locationEn,
        ru: locationRu
      },
      summonMats: {
        en: matsEn,
        ru: matsRu
      },
      trophy: {
        en: trophyEn,
        ru: trophyRu
      },
      note: {
        en: en.alertNote,
        ru: ru.alertNote || en.alertNote
      },
      drops: en.classes
    };
  });

  // Construct item registry with bilingual names & rarity
  const itemRegistry = {};

  // 1. Mythics
  mythicPoolEn.forEach(m => {
    itemRegistry[m.name] = {
      name: {
        en: m.name,
        ru: RU_ITEM_NAMES[m.name] || m.name
      },
      rarity: 'mythic',
      classes: m.classes
    };
  });

  // 2. General Uniques
  generalPoolEn.forEach(itemName => {
    if (!itemRegistry[itemName]) {
      itemRegistry[itemName] = {
        name: {
          en: itemName,
          ru: RU_ITEM_NAMES[itemName] || itemName
        },
        rarity: 'unique',
        classes: 'All'
      };
    }
  });

  // 3. Boss-specific Uniques
  mergedBosses.forEach(b => {
    Object.entries(b.drops).forEach(([clsKey, items]) => {
      items.forEach(itemName => {
        if (!itemRegistry[itemName]) {
          itemRegistry[itemName] = {
            name: {
              en: itemName,
              ru: RU_ITEM_NAMES[itemName] || itemName
            },
            rarity: 'unique',
            classes: clsKey
          };
        }
      });
    });
  });

  const finalOutput = {
    updatedAt: new Date().toISOString(),
    source: "https://tools.infinitybuilds.gg/en/database/boss-loot-tables",
    classes: [
      { id: "all", name: { en: "All Classes", ru: "Все классы" } },
      { id: "barbarian", name: { en: "Barbarian", ru: "Варвар" } },
      { id: "druid", name: { en: "Druid", ru: "Друид" } },
      { id: "necromancer", name: { en: "Necromancer", ru: "Некромант" } },
      { id: "rogue", name: { en: "Rogue", ru: "Разбойник" } },
      { id: "sorcerer", name: { en: "Sorcerer", ru: "Волшебник" } },
      { id: "spiritborn", name: { en: "Spiritborn", ru: "Наследник духов" } },
      { id: "paladin", name: { en: "Paladin", ru: "Паладин" } },
      { id: "warlock", name: { en: "Warlock", ru: "Чернокнижник" } }
    ],
    generalPool: generalPoolEn,
    mythicPool: mythicPoolEn.map(m => m.name),
    bosses: mergedBosses,
    items: itemRegistry
  };

  const outputPath = path.join(__dirname, '../data/d4-boss-loot.json');
  fs.writeFileSync(outputPath, JSON.stringify(finalOutput, null, 2), 'utf-8');
  console.log(`[Import] Successfully saved to ${outputPath}`);
  console.log(`   - Bosses: ${finalOutput.bosses.length}`);
  console.log(`   - Unique items cataloged: ${Object.keys(finalOutput.items).length}`);
}

scrapeAndBuildLootJson().catch(console.error);
