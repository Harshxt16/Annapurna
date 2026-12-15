type DishSpec =
  | { kind: 'thali' }
  | {
      kind: 'curry';
      gravy: string;
      gravyDark: string;
      piece:
        | 'paneer'
        | 'bhurji'
        | 'chaap'
        | 'kofta'
        | 'aloo'
        | 'mushroom'
        | 'mixveg'
        | 'dal'
        | 'rajma'
        | 'chana'
        | 'keema';
      peas?: boolean;
      capsicum?: boolean;
      cream?: boolean;
      butter?: boolean;
      tadka?: boolean;
      pepper?: boolean;
      herbs?: boolean;
      ginger?: boolean;
      nuts?: boolean;
      char?: boolean;
    }
  | {
      kind: 'snack';
      shape: 'chaap-skewer' | 'stuffed-chaap' | 'kfc-chaap' | 'paneer-tikka' | 'mushroom-tikka';
      marinade: 'malai' | 'masala' | 'haryali' | 'achari' | 'afghani';
    }
  | {
      kind: 'roll';
      filling: 'chaap' | 'stuffed-chaap' | 'paneer' | 'mushroom';
      marinade: 'malai' | 'masala' | 'haryali' | 'achari' | 'afghani';
    }
  | {
      kind: 'rice-dish';
      style: 'plain' | 'zeera' | 'mattar' | 'veg' | 'navratan' | 'paneer' | 'biryani-veg' | 'biryani-paneer' | 'biryani-mushroom';
    }
  | {
      kind: 'fried-rice';
      variant: 'veg' | 'chilli-garlic' | 'paneer' | 'schezwan';
    }
  | {
      kind: 'noodles';
      variant: 'hakka' | 'chowmein' | 'singapuri' | 'paneer' | 'mushroom';
    }
  | {
      kind: 'chinese-snack';
      variant:
        | 'kfc-momo'
        | 'veg-spring-roll'
        | 'paneer-spring-roll'
        | 'potato-chips'
        | 'potato-chilli'
        | 'potato-honey-chilli'
        | 'paneer-chilli'
        | 'veg-manchurian'
        | 'paneer-manchurian'
        | 'baby-corn';
    }
  | {
      kind: 'roti';
      variant: 'tawa' | 'rumali' | 'laccha' | 'aloo' | 'veg' | 'paneer';
    }
  | {
      kind: 'raita';
      variant: 'plain' | 'boondi' | 'mix' | 'pineapple' | 'aloo';
    }
  | {
      kind: 'drink';
      variant: 'cold-drink' | 'water' | 'neebu-pani' | 'neebu-soda' | 'lassi';
    };

const DISH_SPECS: Record<string, DishSpec> = {
  // Special
  'special-veg-deluxe-thali': { kind: 'thali' },

  // Indian Curry
  'ic-kadhai-paneer': {
    kind: 'curry',
    gravy: '#C94420',
    gravyDark: '#8E290F',
    piece: 'paneer',
    capsicum: true,
    herbs: true,
    ginger: true,
  },
  'ic-paneer-mater-bhujia': {
    kind: 'curry',
    gravy: '#E3A43A',
    gravyDark: '#B37317',
    piece: 'bhurji',
    peas: true,
    herbs: true,
  },
  'ic-paneer-tikka-masala': {
    kind: 'curry',
    gravy: '#CE3E1D',
    gravyDark: '#8D230D',
    piece: 'paneer',
    char: true,
    cream: true,
    capsicum: true,
  },
  'ic-shahi-paneer': {
    kind: 'curry',
    gravy: '#E39F3B',
    gravyDark: '#B66F17',
    piece: 'paneer',
    cream: true,
    nuts: true,
  },
  'ic-paneer-butter-masala': {
    kind: 'curry',
    gravy: '#D65126',
    gravyDark: '#9A2E11',
    piece: 'paneer',
    cream: true,
    butter: true,
  },
  'ic-malai-kofta': {
    kind: 'curry',
    gravy: '#E8B867',
    gravyDark: '#BF8833',
    piece: 'kofta',
    cream: true,
    nuts: true,
    herbs: true,
  },
  'ic-mushroom-mater': {
    kind: 'curry',
    gravy: '#9E4B23',
    gravyDark: '#6A2D11',
    piece: 'mushroom',
    peas: true,
    herbs: true,
  },
  'ic-mix-veg': {
    kind: 'curry',
    gravy: '#B85A25',
    gravyDark: '#7C3712',
    piece: 'mixveg',
    peas: true,
    herbs: true,
  },
  'ic-mater-paneer': {
    kind: 'curry',
    gravy: '#C84722',
    gravyDark: '#8E2A10',
    piece: 'paneer',
    peas: true,
    herbs: true,
  },
  'ic-paneer-lawabdar': {
    kind: 'curry',
    gravy: '#D14823',
    gravyDark: '#94290F',
    piece: 'paneer',
    cream: true,
    ginger: true,
    herbs: true,
  },
  'ic-kothmeri-paneer': {
    kind: 'curry',
    gravy: '#5B7A31',
    gravyDark: '#3B531B',
    piece: 'paneer',
    herbs: true,
    cream: true,
  },
  'ic-palak-paneer': {
    kind: 'curry',
    gravy: '#2E6F36',
    gravyDark: '#1C4A22',
    piece: 'paneer',
    cream: true,
  },
  'ic-kali-mirch-paneer': {
    kind: 'curry',
    gravy: '#EBE0C8',
    gravyDark: '#C8B897',
    piece: 'paneer',
    pepper: true,
    cream: true,
  },
  'ic-dum-aloo-kashmiri': {
    kind: 'curry',
    gravy: '#B52D1B',
    gravyDark: '#7B190D',
    piece: 'aloo',
    herbs: true,
  },
  'ic-zeera-aloo': {
    kind: 'curry',
    gravy: '#DC9F33',
    gravyDark: '#AA7216',
    piece: 'aloo',
    pepper: true,
    herbs: true,
  },
  'ic-dal-makhani': {
    kind: 'curry',
    gravy: '#6E2B19',
    gravyDark: '#47180C',
    piece: 'dal',
    cream: true,
    butter: true,
  },
  'ic-rajma-masala': {
    kind: 'curry',
    gravy: '#8C2F1E',
    gravyDark: '#5A1B10',
    piece: 'rajma',
    ginger: true,
    herbs: true,
  },
  'ic-dal-tadka': {
    kind: 'curry',
    gravy: '#DF9B24',
    gravyDark: '#AD700D',
    piece: 'dal',
    tadka: true,
    herbs: true,
  },
  'ic-channa-masala': {
    kind: 'curry',
    gravy: '#A75021',
    gravyDark: '#713210',
    piece: 'chana',
    herbs: true,
  },
  'ic-pindi-channa': {
    kind: 'curry',
    gravy: '#542B17',
    gravyDark: '#33170A',
    piece: 'chana',
    ginger: true,
    herbs: true,
  },

  // Soya Chaap Curry
  'scc-kothmeri-chaap': {
    kind: 'curry',
    gravy: '#58782F',
    gravyDark: '#39511A',
    piece: 'chaap',
    herbs: true,
  },
  'scc-lawabdar-chaap': {
    kind: 'curry',
    gravy: '#CF4521',
    gravyDark: '#8E280F',
    piece: 'chaap',
    cream: true,
    ginger: true,
  },
  'scc-haryali-chaap': {
    kind: 'curry',
    gravy: '#2D6B35',
    gravyDark: '#1A4520',
    piece: 'chaap',
    herbs: true,
    cream: true,
  },
  'scc-chaap-tikka-masala': {
    kind: 'curry',
    gravy: '#CB3E1B',
    gravyDark: '#8A230B',
    piece: 'chaap',
    char: true,
    capsicum: true,
  },
  'scc-kadhai-chaap': {
    kind: 'curry',
    gravy: '#C3421E',
    gravyDark: '#84260D',
    piece: 'chaap',
    capsicum: true,
    herbs: true,
  },
  'scc-shahi-chaap': {
    kind: 'curry',
    gravy: '#E19D37',
    gravyDark: '#B37117',
    piece: 'chaap',
    cream: true,
    nuts: true,
  },
  'scc-kali-mirch-chaap': {
    kind: 'curry',
    gravy: '#EADEC6',
    gravyDark: '#C4B391',
    piece: 'chaap',
    pepper: true,
  },
  'scc-chaap-butter-masala': {
    kind: 'curry',
    gravy: '#D85227',
    gravyDark: '#9A2E11',
    piece: 'chaap',
    cream: true,
    butter: true,
  },
  'scc-chaap-keema-mater': {
    kind: 'curry',
    gravy: '#9A3D1D',
    gravyDark: '#64240E',
    piece: 'keema',
    peas: true,
    ginger: true,
    herbs: true,
  },
  'scc-tawa-chaap': {
    kind: 'curry',
    gravy: '#6D2C15',
    gravyDark: '#441809',
    piece: 'chaap',
    char: true,
    ginger: true,
    herbs: true,
  },

  // Veg Snacks
  'vs-malai-chaap': { kind: 'snack', shape: 'chaap-skewer', marinade: 'malai' },
  'vs-masala-chaap': { kind: 'snack', shape: 'chaap-skewer', marinade: 'masala' },
  'vs-haryali-chaap': { kind: 'snack', shape: 'chaap-skewer', marinade: 'haryali' },
  'vs-achari-chaap': { kind: 'snack', shape: 'chaap-skewer', marinade: 'achari' },
  'vs-afghani-chaap': { kind: 'snack', shape: 'chaap-skewer', marinade: 'afghani' },
  'vs-malai-staffed-chaap': { kind: 'snack', shape: 'stuffed-chaap', marinade: 'malai' },
  'vs-masala-staffed-chaap': { kind: 'snack', shape: 'stuffed-chaap', marinade: 'masala' },
  'vs-kfc-chaap': { kind: 'snack', shape: 'kfc-chaap', marinade: 'masala' },
  'vs-malai-paneer-tikka': { kind: 'snack', shape: 'paneer-tikka', marinade: 'malai' },
  'vs-masala-paneer-tikka': { kind: 'snack', shape: 'paneer-tikka', marinade: 'masala' },
  'vs-haryali-paneer-tikka': { kind: 'snack', shape: 'paneer-tikka', marinade: 'haryali' },
  'vs-achari-paneer-tikka': { kind: 'snack', shape: 'paneer-tikka', marinade: 'achari' },
  'vs-mushroom-tikka': { kind: 'snack', shape: 'mushroom-tikka', marinade: 'masala' },

  // Veg Snacks Rolls
  'vsr-malai-chaap-roll': { kind: 'roll', filling: 'chaap', marinade: 'malai' },
  'vsr-masala-chaap-roll': { kind: 'roll', filling: 'chaap', marinade: 'masala' },
  'vsr-haryali-chaap-roll': { kind: 'roll', filling: 'chaap', marinade: 'haryali' },
  'vsr-achari-chaap-roll': { kind: 'roll', filling: 'chaap', marinade: 'achari' },
  'vsr-afghani-chaap-roll': { kind: 'roll', filling: 'chaap', marinade: 'afghani' },
  'vsr-malai-staffed-roll': { kind: 'roll', filling: 'stuffed-chaap', marinade: 'malai' },
  'vsr-masala-staffed-roll': { kind: 'roll', filling: 'stuffed-chaap', marinade: 'masala' },
  'vsr-malai-paneer-tikka-roll': { kind: 'roll', filling: 'paneer', marinade: 'malai' },
  'vsr-masala-paneer-tikka-roll': { kind: 'roll', filling: 'paneer', marinade: 'masala' },
  'vsr-haryali-paneer-tikka-roll': { kind: 'roll', filling: 'paneer', marinade: 'haryali' },
  'vsr-mushroom-tikka-roll': { kind: 'roll', filling: 'mushroom', marinade: 'masala' },

  // Chinese
  'ch-veg-fried-rice': { kind: 'fried-rice', variant: 'veg' },
  'ch-veg-chilli-garlic-fried-rice': { kind: 'fried-rice', variant: 'chilli-garlic' },
  'ch-paneer-fried-rice': { kind: 'fried-rice', variant: 'paneer' },
  'ch-schezwan-fried-rice': { kind: 'fried-rice', variant: 'schezwan' },
  'ch-haka-noodles': { kind: 'noodles', variant: 'hakka' },
  'ch-veg-chowmein': { kind: 'noodles', variant: 'chowmein' },
  'ch-veg-singapuri-chowmein': { kind: 'noodles', variant: 'singapuri' },
  'ch-veg-paneer-chowmein': { kind: 'noodles', variant: 'paneer' },
  'ch-veg-mushroom-chowmein': { kind: 'noodles', variant: 'mushroom' },
  'ch-kfc-momo': { kind: 'chinese-snack', variant: 'kfc-momo' },

  // Veg Chinese Snacks
  'vcs-veg-spring-roll': { kind: 'chinese-snack', variant: 'veg-spring-roll' },
  'vcs-paneer-spring-roll': { kind: 'chinese-snack', variant: 'paneer-spring-roll' },
  'vcs-potato-chips': { kind: 'chinese-snack', variant: 'potato-chips' },
  'vcs-potato-chilli': { kind: 'chinese-snack', variant: 'potato-chilli' },
  'vcs-potato-honey-chilli': { kind: 'chinese-snack', variant: 'potato-honey-chilli' },
  'vcs-paneer-chilli': { kind: 'chinese-snack', variant: 'paneer-chilli' },
  'vcs-veg-manchurian': { kind: 'chinese-snack', variant: 'veg-manchurian' },
  'vcs-paneer-manchurian': { kind: 'chinese-snack', variant: 'paneer-manchurian' },
  'vcs-baby-corn-crispy': { kind: 'chinese-snack', variant: 'baby-corn' },

  // Roti
  'rt-tawa-roti': { kind: 'roti', variant: 'tawa' },
  'rt-rumali-roti': { kind: 'roti', variant: 'rumali' },
  'rt-laccha-paratha': { kind: 'roti', variant: 'laccha' },
  'rt-aloo-paratha': { kind: 'roti', variant: 'aloo' },
  'rt-veg-mix-paratha': { kind: 'roti', variant: 'veg' },
  'rt-paneer-paratha': { kind: 'roti', variant: 'paneer' },

  // Rice
  'rc-plain-rice': { kind: 'rice-dish', style: 'plain' },
  'rc-zeera-rice': { kind: 'rice-dish', style: 'zeera' },
  'rc-mattar-pulao': { kind: 'rice-dish', style: 'mattar' },
  'rc-veg-pulao': { kind: 'rice-dish', style: 'veg' },
  'rc-nav-ratan-pulao': { kind: 'rice-dish', style: 'navratan' },
  'rc-paneer-pulao': { kind: 'rice-dish', style: 'paneer' },
  'rc-veg-biryani': { kind: 'rice-dish', style: 'biryani-veg' },
  'rc-paneer-biryani': { kind: 'rice-dish', style: 'biryani-paneer' },
  'rc-mushroom-biryani': { kind: 'rice-dish', style: 'biryani-mushroom' },

  // Raita
  'ra-plain-dahi': { kind: 'raita', variant: 'plain' },
  'ra-boondi-raita': { kind: 'raita', variant: 'boondi' },
  'ra-mix-raita': { kind: 'raita', variant: 'mix' },
  'ra-pineapple-raita': { kind: 'raita', variant: 'pineapple' },
  'ra-aloo-raita': { kind: 'raita', variant: 'aloo' },

  // Drinks
  'dr-cold-drinks': { kind: 'drink', variant: 'cold-drink' },
  'dr-water-bottle': { kind: 'drink', variant: 'water' },
  'dr-neebu-pani': { kind: 'drink', variant: 'neebu-pani' },
  'dr-neebu-soda': { kind: 'drink', variant: 'neebu-soda' },
  'dr-lassi': { kind: 'drink', variant: 'lassi' },
};

const MARINADE_COLORS: Record<
  'malai' | 'masala' | 'haryali' | 'achari' | 'afghani',
  { base: string; shade: string; char: string }
> = {
  malai: { base: '#FAF0DA', shade: '#DFC99D', char: '#73441D' },
  masala: { base: '#D4491F', shade: '#99280B', char: '#3E1306' },
  haryali: { base: '#468339', shade: '#2A5520', char: '#183012' },
  achari: { base: '#C7581A', shade: '#8E3308', char: '#2E1608' },
  afghani: { base: '#F5E4B8', shade: '#D4B776', char: '#6E4A1C' },
};

function inferSpecForCustomDish(dishName: string, categoryId: string): DishSpec {
  const n = dishName.toLowerCase();
  if (categoryId === 'drinks' || /lassi|soda|pani|water|drink|cola/.test(n)) {
    if (/water/.test(n)) return { kind: 'drink', variant: 'water' };
    if (/lassi/.test(n)) return { kind: 'drink', variant: 'lassi' };
    if (/soda/.test(n)) return { kind: 'drink', variant: 'neebu-soda' };
    if (/neebu|nimbu|lemon/.test(n)) return { kind: 'drink', variant: 'neebu-pani' };
    return { kind: 'drink', variant: 'cold-drink' };
  }
  if (categoryId === 'raita' || /raita|dahi|curd/.test(n)) {
    if (/boondi/.test(n)) return { kind: 'raita', variant: 'boondi' };
    if (/pineapple/.test(n)) return { kind: 'raita', variant: 'pineapple' };
    if (/aloo/.test(n)) return { kind: 'raita', variant: 'aloo' };
    if (/plain/.test(n)) return { kind: 'raita', variant: 'plain' };
    return { kind: 'raita', variant: 'mix' };
  }
  if (categoryId === 'roti' || /roti|paratha|naan|kulcha/.test(n)) {
    if (/rumali/.test(n)) return { kind: 'roti', variant: 'rumali' };
    if (/laccha/.test(n)) return { kind: 'roti', variant: 'laccha' };
    if (/aloo/.test(n)) return { kind: 'roti', variant: 'aloo' };
    if (/paneer/.test(n)) return { kind: 'roti', variant: 'paneer' };
    if (/paratha/.test(n)) return { kind: 'roti', variant: 'veg' };
    return { kind: 'roti', variant: 'tawa' };
  }
  if (categoryId === 'rice' || /biryani|pulao|rice/.test(n)) {
    if (/fried rice|schezwan/.test(n)) {
      return { kind: 'fried-rice', variant: /paneer/.test(n) ? 'paneer' : 'veg' };
    }
    if (/biryani/.test(n)) {
      return { kind: 'rice-dish', style: /paneer/.test(n) ? 'biryani-paneer' : 'biryani-veg' };
    }
    if (/zeera|jeera/.test(n)) return { kind: 'rice-dish', style: 'zeera' };
    if (/paneer/.test(n)) return { kind: 'rice-dish', style: 'paneer' };
    if (/mattar|matar/.test(n)) return { kind: 'rice-dish', style: 'mattar' };
    return { kind: 'rice-dish', style: 'veg' };
  }
  if (categoryId === 'veg-snacks-rolls' || /roll/.test(n)) {
    const marinade = /malai/.test(n)
      ? 'malai'
      : /haryali|hariyali/.test(n)
        ? 'haryali'
        : /achari/.test(n)
          ? 'achari'
          : /afghani/.test(n)
            ? 'afghani'
            : 'masala';
    const filling = /paneer/.test(n)
      ? 'paneer'
      : /mushroom/.test(n)
        ? 'mushroom'
        : 'chaap';
    return { kind: 'roll', filling, marinade };
  }
  if (categoryId === 'chinese' || /noodle|chowmein|momo/.test(n)) {
    if (/momo/.test(n)) return { kind: 'chinese-snack', variant: 'kfc-momo' };
    if (/singapuri/.test(n)) return { kind: 'noodles', variant: 'singapuri' };
    if (/paneer/.test(n)) return { kind: 'noodles', variant: 'paneer' };
    if (/mushroom/.test(n)) return { kind: 'noodles', variant: 'mushroom' };
    if (/hakka|haka/.test(n)) return { kind: 'noodles', variant: 'hakka' };
    return { kind: 'noodles', variant: 'chowmein' };
  }
  if (categoryId === 'veg-chinese-snacks' || /manchurian|chilli|crispy|spring/.test(n)) {
    if (/manchurian/.test(n)) {
      return { kind: 'chinese-snack', variant: /paneer/.test(n) ? 'paneer-manchurian' : 'veg-manchurian' };
    }
    if (/honey/.test(n)) return { kind: 'chinese-snack', variant: 'potato-honey-chilli' };
    if (/potato/.test(n)) return { kind: 'chinese-snack', variant: 'potato-chilli' };
    if (/baby corn/.test(n)) return { kind: 'chinese-snack', variant: 'baby-corn' };
    return { kind: 'chinese-snack', variant: 'paneer-chilli' };
  }
  if (categoryId === 'veg-snacks' || /tikka|kfc/.test(n)) {
    const marinade = /malai/.test(n)
      ? 'malai'
      : /haryali|hariyali/.test(n)
        ? 'haryali'
        : /achari/.test(n)
          ? 'achari'
          : /afghani/.test(n)
            ? 'afghani'
            : 'masala';
    if (/paneer/.test(n)) return { kind: 'snack', shape: 'paneer-tikka', marinade };
    if (/mushroom/.test(n)) return { kind: 'snack', shape: 'mushroom-tikka', marinade };
    return { kind: 'snack', shape: 'chaap-skewer', marinade };
  }
  if (categoryId === 'soya-chaap-curry' || /chaap/.test(n)) {
    return {
      kind: 'curry',
      gravy: /haryali/.test(n) ? '#2D6B35' : /shahi/.test(n) ? '#E19D37' : '#D04923',
      gravyDark: /haryali/.test(n) ? '#1A4520' : /shahi/.test(n) ? '#B37117' : '#8E290F',
      piece: 'chaap',
      herbs: true,
    };
  }
  if (/thali/.test(n)) return { kind: 'thali' };
  if (/palak|saag/.test(n)) {
    return { kind: 'curry', gravy: '#2E6F36', gravyDark: '#1C4A22', piece: 'paneer', cream: true };
  }
  if (/dal/.test(n)) {
    return {
      kind: 'curry',
      gravy: /makhani/.test(n) ? '#6E2B19' : '#DF9B24',
      gravyDark: /makhani/.test(n) ? '#47180C' : '#AD700D',
      piece: 'dal',
      tadka: !/makhani/.test(n),
      cream: /makhani/.test(n),
    };
  }
  return {
    kind: 'curry',
    gravy: '#CC4822',
    gravyDark: '#8E290F',
    piece: /mushroom/.test(n) ? 'mushroom' : /aloo/.test(n) ? 'aloo' : 'paneer',
    herbs: true,
  };
}

function wrapSvg(inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80">
  <rect width="80" height="80" fill="#FBF3E0"/>
  <rect x="2" y="2" width="76" height="76" fill="none" stroke="#1E1612" stroke-opacity="0.16" stroke-width="1"/>
  ${inner}
</svg>`;
}

function renderThaliSvg(): string {
  return wrapSvg(`
    <ellipse cx="40" cy="43" rx="33" ry="30" fill="#B89B72" stroke="#1E1612" stroke-width="1.3"/>
    <circle cx="40" cy="40" r="30" fill="#E3D4B7" stroke="#5A483A" stroke-width="1.2"/>
    <circle cx="40" cy="40" r="27" fill="#EFE4CE"/>
    <!-- Top katoris: Paneer, Dal, Mix Veg -->
    <circle cx="24" cy="26" r="8" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="24" cy="26" r="6.3" fill="#D14A22"/>
    <rect x="21" y="24" width="3.5" height="3.5" rx="0.6" fill="#FFF8E8"/>
    <rect x="25.5" y="26" width="3" height="3" rx="0.6" fill="#FFF8E8"/>
    <circle cx="40" cy="21" r="8" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="40" cy="21" r="6.3" fill="#6F2B1A"/>
    <path d="M37 21 Q40 18 43 21" fill="none" stroke="#FFF9EE" stroke-width="1.1"/>
    <circle cx="56" cy="26" r="8" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="56" cy="26" r="6.3" fill="#C47824"/>
    <circle cx="54.5" cy="25" r="1.4" fill="#3D7D32"/>
    <circle cx="57.5" cy="27" r="1.4" fill="#D94520"/>
    <!-- Right katoris: Raita & Sweet -->
    <circle cx="58" cy="42" r="7" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="58" cy="42" r="5.4" fill="#F8F2E2"/>
    <circle cx="57" cy="41" r="1.1" fill="#D98A28"/>
    <circle cx="59.5" cy="43" r="1.1" fill="#D98A28"/>
    <circle cx="52" cy="56" r="6.5" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="52" cy="56" r="3.4" fill="#7D3212"/>
    <!-- Rice mound -->
    <ellipse cx="40" cy="41" rx="9" ry="7.5" fill="#FFFDF9" stroke="#CBB994" stroke-width="0.9"/>
    <circle cx="38" cy="39" r="0.8" fill="#8C5927"/>
    <circle cx="42" cy="42" r="0.8" fill="#3D7D32"/>
    <!-- Rotis & Salad -->
    <circle cx="26" cy="51" r="10.5" fill="#DFBE86" stroke="#8C6232" stroke-width="1"/>
    <circle cx="24" cy="49" r="1.3" fill="#7C4D1E" opacity="0.65"/>
    <circle cx="28" cy="53" r="1.5" fill="#7C4D1E" opacity="0.65"/>
    <circle cx="20" cy="39" r="3" fill="#639D41"/>
    <circle cx="22" cy="37" r="2.2" fill="#D84635"/>
  `);
}

function renderCurrySvg(spec: Extract<DishSpec, { kind: 'curry' }>): string {
  const pieces: string[] = [];

  if (spec.piece === 'paneer') {
    pieces.push(
      `<g>
        <rect x="24" y="34" width="9" height="8" rx="1.4" fill="#FFFDF7" stroke="#D8C8AA" stroke-width="0.8"/>
        <rect x="43" y="32" width="9" height="8" rx="1.4" fill="#FFFDF7" stroke="#D8C8AA" stroke-width="0.8"/>
        <rect x="33" y="43" width="10" height="8.5" rx="1.4" fill="#FFF9EE" stroke="#D8C8AA" stroke-width="0.8"/>
        <rect x="22" y="45" width="7.5" height="6.5" rx="1.2" fill="#FFFDF7" stroke="#D8C8AA" stroke-width="0.8"/>
        <rect x="47" y="44" width="8" height="7" rx="1.2" fill="#FFF9EE" stroke="#D8C8AA" stroke-width="0.8"/>
      </g>`
    );
    if (spec.char) {
      pieces.push(
        `<g stroke="#6C2D12" stroke-width="1.1" opacity="0.75">
          <line x1="25" y1="36" x2="31" y2="36"/><line x1="44" y1="34" x2="50" y2="34"/>
          <line x1="35" y1="45" x2="41" y2="45"/>
        </g>`
      );
    }
  } else if (spec.piece === 'bhurji') {
    const spots = [
      [25, 36], [31, 34], [37, 37], [43, 34], [49, 36], [53, 41],
      [27, 43], [33, 42], [40, 44], [47, 43], [31, 49], [39, 50], [46, 49],
    ];
    pieces.push(
      spots
        .map(
          ([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="${i % 2 === 0 ? 3.2 : 2.6}" fill="${
              i % 3 === 0 ? '#FFFDF5' : '#F4D896'
            }" stroke="#C69539" stroke-width="0.5"/>`
        )
        .join('')
    );
  } else if (spec.piece === 'chaap') {
    pieces.push(
      `<g>
        <ellipse cx="29" cy="39" rx="7" ry="4.5" transform="rotate(-18 29 39)" fill="#EFE1C2" stroke="#9B6E3A" stroke-width="0.9"/>
        <ellipse cx="48" cy="38" rx="7" ry="4.5" transform="rotate(15 48 38)" fill="#EFE1C2" stroke="#9B6E3A" stroke-width="0.9"/>
        <ellipse cx="38" cy="48" rx="7.5" ry="4.6" fill="#F5E9CE" stroke="#9B6E3A" stroke-width="0.9"/>
        <line x1="25" y1="39" x2="33" y2="37" stroke="#A8743A" stroke-width="0.8"/>
        <line x1="44" y1="37" x2="52" y2="39" stroke="#A8743A" stroke-width="0.8"/>
        <line x1="34" y1="48" x2="42" y2="48" stroke="#A8743A" stroke-width="0.8"/>
      </g>`
    );
    if (spec.char) {
      pieces.push(
        `<g stroke="#4E1F0B" stroke-width="1.2" opacity="0.7">
          <line x1="27" y1="36" x2="31" y2="42"/>
          <line x1="46" y1="35" x2="50" y2="41"/>
        </g>`
      );
    }
  } else if (spec.piece === 'kofta') {
    pieces.push(
      `<g>
        <ellipse cx="30" cy="42" rx="8.5" ry="7" fill="#C97E2C" stroke="#75410E" stroke-width="1"/>
        <ellipse cx="49" cy="43" rx="8.5" ry="7" fill="#C97E2C" stroke="#75410E" stroke-width="1"/>
        <ellipse cx="29" cy="40" rx="4" ry="2.2" fill="#E39F4D" opacity="0.65"/>
        <ellipse cx="48" cy="41" rx="4" ry="2.2" fill="#E39F4D" opacity="0.65"/>
      </g>`
    );
  } else if (spec.piece === 'aloo') {
    pieces.push(
      `<g fill="#F2CA66" stroke="#A87822" stroke-width="0.8">
        <circle cx="29" cy="40" r="6"/>
        <circle cx="48" cy="39" r="5.5"/>
        <circle cx="38" cy="48" r="6"/>
        <circle cx="52" cy="48" r="4.5"/>
      </g>`
    );
  } else if (spec.piece === 'mushroom') {
    pieces.push(
      `<g>
        <path d="M23 41 C23 34 34 34 34 41 Z" fill="#EFE4D2" stroke="#7B5E47" stroke-width="0.9"/>
        <rect x="27" y="41" width="3" height="4" fill="#E4D4BE"/>
        <path d="M43 39 C43 32 54 32 54 39 Z" fill="#EFE4D2" stroke="#7B5E47" stroke-width="0.9"/>
        <rect x="47" y="39" width="3" height="4" fill="#E4D4BE"/>
        <path d="M33 49 C33 43 44 43 44 49 Z" fill="#EFE4D2" stroke="#7B5E47" stroke-width="0.9"/>
      </g>`
    );
  } else if (spec.piece === 'mixveg') {
    pieces.push(
      `<g>
        <rect x="25" y="38" width="6" height="5" rx="1" fill="#E86522"/>
        <rect x="46" y="36" width="6" height="5" rx="1" fill="#E86522"/>
        <circle cx="37" cy="40" r="4.5" fill="#F2EAD7" stroke="#BDAE8B" stroke-width="0.7"/>
        <rect x="30" y="47" width="8" height="3" rx="1.2" fill="#468E35"/>
        <rect x="43" y="46" width="7" height="5.5" rx="1" fill="#FFFDF7"/>
      </g>`
    );
  } else if (spec.piece === 'dal') {
    pieces.push(
      `<g fill="${spec.gravyDark}" opacity="0.45">
        <ellipse cx="28" cy="41" rx="2.5" ry="1.6"/>
        <ellipse cx="47" cy="39" rx="2.6" ry="1.6"/>
        <ellipse cx="35" cy="49" rx="2.5" ry="1.6"/>
        <ellipse cx="51" cy="46" rx="2.2" ry="1.4"/>
      </g>`
    );
  } else if (spec.piece === 'rajma') {
    pieces.push(
      `<g fill="#5D1615" stroke="#360908" stroke-width="0.6">
        <ellipse cx="28" cy="39" rx="4.2" ry="2.6" transform="rotate(-25 28 39)"/>
        <ellipse cx="42" cy="37" rx="4.2" ry="2.6" transform="rotate(20 42 37)"/>
        <ellipse cx="51" cy="43" rx="4" ry="2.5" transform="rotate(-15 51 43)"/>
        <ellipse cx="33" cy="47" rx="4.2" ry="2.6" transform="rotate(10 33 47)"/>
        <ellipse cx="45" cy="49" rx="4" ry="2.5" transform="rotate(-30 45 49)"/>
      </g>`
    );
  } else if (spec.piece === 'chana') {
    pieces.push(
      `<g fill="#D59A4E" stroke="#7A4C16" stroke-width="0.7">
        <circle cx="28" cy="39" r="3.4"/>
        <circle cx="38" cy="36" r="3.3"/>
        <circle cx="49" cy="40" r="3.4"/>
        <circle cx="33" cy="46" r="3.5"/>
        <circle cx="44" cy="48" r="3.4"/>
        <circle cx="52" cy="47" r="3.1"/>
        <circle cx="24" cy="46" r="3.1"/>
      </g>`
    );
  } else if (spec.piece === 'keema') {
    const bits = [
      [25, 38], [30, 36], [35, 40], [41, 36], [47, 38], [52, 41],
      [27, 45], [34, 46], [40, 44], [46, 47], [51, 47], [38, 51],
    ];
    pieces.push(
      bits
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#D59A62" stroke="#6E3514" stroke-width="0.4"/>`)
        .join('')
    );
  }

  const extras: string[] = [];
  if (spec.peas) {
    extras.push(
      `<g fill="#499B39" stroke="#265E1B" stroke-width="0.5">
        <circle cx="24" cy="41" r="2.3"/><circle cx="39" cy="36" r="2.3"/>
        <circle cx="53" cy="42" r="2.2"/><circle cx="29" cy="50" r="2.3"/><circle cx="46" cy="51" r="2.2"/>
      </g>`
    );
  }
  if (spec.capsicum) {
    extras.push(
      `<g>
        <path d="M21 37 Q25 34 29 37" fill="none" stroke="#378B2E" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M49 46 Q53 43 56 47" fill="none" stroke="#378B2E" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M36 33 Q40 31 43 34" fill="none" stroke="#E23A24" stroke-width="2" stroke-linecap="round"/>
      </g>`
    );
  }
  if (spec.cream) {
    extras.push(
      `<path d="M27 42 C33 34 49 36 47 45 C45 52 30 51 35 43 C38 39 43 42 40 45" fill="none" stroke="#FFFDF8" stroke-width="1.8" stroke-linecap="round" opacity="0.92"/>`
    );
  }
  if (spec.butter) {
    extras.push(
      `<rect x="35" y="38" width="9" height="7" rx="1.2" transform="rotate(-10 39 41)" fill="#FFE066" stroke="#C59318" stroke-width="0.8"/>`
    );
  }
  if (spec.tadka) {
    extras.push(
      `<g>
        <path d="M26 39 Q39 32 52 40" fill="none" stroke="#C62B14" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M33 43 Q40 39 47 44" fill="none" stroke="#9B1B0A" stroke-width="2" stroke-linecap="round"/>
        <circle cx="36" cy="38" r="1" fill="#3B2313"/><circle cx="44" cy="41" r="1" fill="#3B2313"/>
      </g>`
    );
  }
  if (spec.pepper) {
    extras.push(
      `<g fill="#2A2018">
        <circle cx="28" cy="36" r="1"/><circle cx="38" cy="41" r="1.1"/>
        <circle cx="49" cy="37" r="1"/><circle cx="32" cy="48" r="1"/><circle cx="44" cy="49" r="1.1"/>
      </g>`
    );
  }
  if (spec.ginger) {
    extras.push(
      `<g stroke="#F3D683" stroke-width="1.3" stroke-linecap="round">
        <line x1="35" y1="36" x2="43" y2="39"/><line x1="36" y1="40" x2="44" y2="37"/>
      </g>`
    );
  }
  if (spec.nuts) {
    extras.push(
      `<g fill="#F6E5BD" stroke="#A68246" stroke-width="0.5">
        <ellipse cx="26" cy="36" rx="2.5" ry="1.3" transform="rotate(-20 26 36)"/>
        <ellipse cx="52" cy="39" rx="2.5" ry="1.3" transform="rotate(25 52 39)"/>
        <circle cx="39" cy="34" r="1" fill="#B3261E"/>
      </g>`
    );
  }
  if (spec.herbs) {
    extras.push(
      `<g fill="#2F7E29">
        <ellipse cx="38" cy="35" rx="3" ry="1.6" transform="rotate(-25 38 35)"/>
        <ellipse cx="42" cy="35" rx="3" ry="1.6" transform="rotate(25 42 35)"/>
        <circle cx="27" cy="47" r="1.3"/><circle cx="51" cy="48" r="1.3"/>
      </g>`
    );
  }

  return wrapSvg(`
    <!-- Hammered Brass Handi / Kadhai -->
    <path d="M10 38 C7 34 12 31 16 35" fill="none" stroke="#9C6B21" stroke-width="3" stroke-linecap="round"/>
    <path d="M70 38 C73 34 68 31 64 35" fill="none" stroke="#9C6B21" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="40" cy="48" rx="25" ry="19" fill="#9E6A26" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="41" rx="25" ry="14" fill="#C99244" stroke="#1E1612" stroke-width="1.2"/>
    <ellipse cx="40" cy="42" rx="22" ry="11.5" fill="${spec.gravyDark}"/>
    <ellipse cx="40" cy="42.5" rx="21" ry="10.8" fill="${spec.gravy}"/>
    ${pieces.join('')}
    ${extras.join('')}
  `);
}

function renderSnackSvg(spec: Extract<DishSpec, { kind: 'snack' }>): string {
  const pal = MARINADE_COLORS[spec.marinade];
  let mainItems = '';

  if (spec.shape === 'chaap-skewer') {
    mainItems = `
      <line x1="16" y1="51" x2="54" y2="23" stroke="#7E562E" stroke-width="1.6"/>
      <ellipse cx="26" cy="43" rx="6.5" ry="4.5" transform="rotate(-35 26 43)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
      <ellipse cx="35" cy="36" rx="6.5" ry="4.5" transform="rotate(-35 35 36)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
      <ellipse cx="44" cy="29" rx="6.2" ry="4.3" transform="rotate(-35 44 29)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
      <path d="M24 41 L28 45 M33 34 L37 38 M42 27 L46 31" stroke="${pal.char}" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>
    `;
  } else if (spec.shape === 'stuffed-chaap') {
    mainItems = `
      <g>
        <ellipse cx="29" cy="44" rx="8.5" ry="5.5" transform="rotate(-20 29 44)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
        <circle cx="31" cy="43" r="3" fill="#FFF7DF" stroke="#4D8B31" stroke-width="0.8"/>
        <ellipse cx="44" cy="34" rx="8.5" ry="5.5" transform="rotate(-20 44 34)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
        <circle cx="46" cy="33" r="3" fill="#FFF7DF" stroke="#4D8B31" stroke-width="0.8"/>
      </g>
    `;
  } else if (spec.shape === 'kfc-chaap') {
    mainItems = `
      <g>
        <path d="M18 45 L25 32 L34 36 L29 49 Z" fill="#D4842A" stroke="#7E420D" stroke-width="1"/>
        <path d="M31 35 L40 24 L49 30 L40 42 Z" fill="#E39735" stroke="#7E420D" stroke-width="1"/>
        <path d="M36 47 L46 36 L55 42 L44 52 Z" fill="#CC7922" stroke="#7E420D" stroke-width="1"/>
        <circle cx="26" cy="39" r="1.2" fill="#FFF2CA"/><circle cx="41" cy="32" r="1.2" fill="#FFF2CA"/>
      </g>
    `;
  } else if (spec.shape === 'paneer-tikka') {
    mainItems = `
      <line x1="16" y1="50" x2="53" y2="24" stroke="#7E562E" stroke-width="1.6"/>
      <rect x="21" y="38" width="9" height="9" rx="1.2" transform="rotate(-20 25 42)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
      <rect x="30" y="33" width="4" height="7" rx="0.8" transform="rotate(-20 32 36)" fill="#3D8D32"/>
      <rect x="34" y="29" width="9" height="9" rx="1.2" transform="rotate(-20 38 33)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
      <rect x="44" y="23" width="7" height="7" rx="1" transform="rotate(-20 47 26)" fill="${pal.base}" stroke="${pal.shade}" stroke-width="1"/>
      <circle cx="25" cy="41" r="1.1" fill="${pal.char}"/><circle cx="38" cy="33" r="1.1" fill="${pal.char}"/>
    `;
  } else {
    mainItems = `
      <line x1="16" y1="50" x2="53" y2="24" stroke="#7E562E" stroke-width="1.6"/>
      <path d="M20 44 C19 36 30 33 32 41 Z" fill="#C44D27" stroke="#5B2412" stroke-width="1"/>
      <path d="M31 36 C30 28 41 25 43 33 Z" fill="#C44D27" stroke="#5B2412" stroke-width="1"/>
      <path d="M41 29 C40 21 51 19 52 27 Z" fill="#C44D27" stroke="#5B2412" stroke-width="1"/>
      <circle cx="35" cy="31" r="1.2" fill="#2A120A"/><circle cx="25" cy="40" r="1.2" fill="#2A120A"/>
    `;
  }

  return wrapSvg(`
    <ellipse cx="40" cy="43" rx="31" ry="25" fill="#F2EAD9" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="43" rx="26" ry="20" fill="#FFFDF7" stroke="#D8CBB3" stroke-width="0.9"/>
    ${mainItems}
    <!-- Mint chutney katori & onion ring -->
    <circle cx="56" cy="50" r="8" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="56" cy="50" r="6" fill="#3C8D3B"/>
    <circle cx="24" cy="53" r="4.5" fill="none" stroke="#B63A76" stroke-width="1.5"/>
    <path d="M46 57 A5 5 0 0 1 53 60 Z" fill="#F5D342" stroke="#9B7A14" stroke-width="0.7"/>
  `);
}

function renderRollSvg(spec: Extract<DishSpec, { kind: 'roll' }>): string {
  const pal = MARINADE_COLORS[spec.marinade];
  const fillingColor = spec.filling === 'mushroom' ? '#A4502D' : pal.base;
  const fillingAccent =
    spec.filling === 'paneer'
      ? `<rect x="27" y="25" width="5" height="5" fill="${fillingColor}" stroke="${pal.shade}" stroke-width="0.7"/>
         <rect x="46" y="29" width="5" height="5" fill="${fillingColor}" stroke="${pal.shade}" stroke-width="0.7"/>`
      : spec.filling === 'stuffed-chaap'
        ? `<circle cx="30" cy="28" r="4" fill="${fillingColor}" stroke="${pal.shade}" stroke-width="0.7"/>
           <circle cx="30" cy="28" r="1.8" fill="#FFFDF7"/>
           <circle cx="48" cy="31" r="4" fill="${fillingColor}" stroke="${pal.shade}" stroke-width="0.7"/>
           <circle cx="48" cy="31" r="1.8" fill="#FFFDF7"/>`
        : `<circle cx="29" cy="28" r="3.5" fill="${fillingColor}" stroke="${pal.shade}" stroke-width="0.7"/>
           <circle cx="47" cy="31" r="3.5" fill="${fillingColor}" stroke="${pal.shade}" stroke-width="0.7"/>`;

  return wrapSvg(`
    <ellipse cx="40" cy="45" rx="31" ry="23" fill="#F4ECDA" stroke="#1E1612" stroke-width="1.3"/>
    <!-- Left Roll Half -->
    <g transform="rotate(-14 30 42)">
      <rect x="20" y="24" width="16" height="34" rx="5" fill="#E8CEA0" stroke="#7E5727" stroke-width="1.2"/>
      <ellipse cx="28" cy="26" rx="7.5" ry="4" fill="#F9E9C8" stroke="#7E5727" stroke-width="1"/>
      <circle cx="25" cy="37" r="1.3" fill="#8A5725" opacity="0.5"/>
      <circle cx="30" cy="47" r="1.5" fill="#8A5725" opacity="0.5"/>
    </g>
    <!-- Right Roll Half -->
    <g transform="rotate(14 48 44)">
      <rect x="41" y="27" width="16" height="33" rx="5" fill="#DFC18D" stroke="#7E5727" stroke-width="1.2"/>
      <ellipse cx="49" cy="29" rx="7.5" ry="4" fill="#F9E9C8" stroke="#7E5727" stroke-width="1"/>
      <circle cx="47" cy="42" r="1.4" fill="#8A5725" opacity="0.5"/>
    </g>
    ${fillingAccent}
    <!-- Mint chutney dip -->
    <circle cx="59" cy="55" r="7" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
    <circle cx="59" cy="55" r="5.2" fill="#3B8D3A"/>
  `);
}

function renderFriedRiceSvg(spec: Extract<DishSpec, { kind: 'fried-rice' }>): string {
  const riceBase =
    spec.variant === 'schezwan'
      ? '#DC5632'
      : spec.variant === 'chilli-garlic'
        ? '#E78A4E'
        : '#FAF4E4';

  const toppings =
    spec.variant === 'paneer'
      ? `<rect x="28" y="32" width="7.5" height="6.5" rx="1" fill="#F4DC9A" stroke="#A66D1F" stroke-width="0.8"/>
         <rect x="45" y="35" width="7.5" height="6.5" rx="1" fill="#F4DC9A" stroke="#A66D1F" stroke-width="0.8"/>
         <circle cx="38" cy="42" r="2" fill="#398F33"/><circle cx="33" cy="29" r="1.8" fill="#E3592B"/>`
      : spec.variant === 'schezwan'
        ? `<rect x="31" y="33" width="6.5" height="6" rx="1" fill="#FFF2D6" stroke="#9B3219" stroke-width="0.7"/>
           <path d="M43 32 Q48 29 52 34" fill="none" stroke="#A1120E" stroke-width="2" stroke-linecap="round"/>
           <circle cx="27" cy="39" r="2" fill="#357F2D"/><circle cx="46" cy="42" r="2" fill="#357F2D"/>`
        : spec.variant === 'chilli-garlic'
          ? `<path d="M27 36 Q32 31 37 36" fill="none" stroke="#B61C12" stroke-width="2" stroke-linecap="round"/>
             <circle cx="45" cy="35" r="2.3" fill="#D59A38"/><circle cx="39" cy="41" r="2" fill="#D59A38"/>
             <circle cx="31" cy="42" r="1.8" fill="#3B8F33"/><circle cx="51" cy="40" r="1.8" fill="#3B8F33"/>`
          : `<circle cx="31" cy="34" r="2" fill="#398F33"/><circle cx="46" cy="34" r="2" fill="#398F33"/>
             <rect x="37" y="31" width="4" height="3.5" fill="#E66224"/>
             <rect x="27" y="40" width="4" height="3.5" fill="#E66224"/>
             <circle cx="43" cy="42" r="2" fill="#398F33"/>`;

  return wrapSvg(`
    <line x1="48" y1="18" x2="66" y2="11" stroke="#6E4420" stroke-width="2" stroke-linecap="round"/>
    <line x1="50" y1="22" x2="67" y2="17" stroke="#6E4420" stroke-width="2" stroke-linecap="round"/>
    <!-- Ceramic Bowl -->
    <path d="M13 41 C13 62 24 68 40 68 C56 68 67 62 67 41 Z" fill="#1D3E6E" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="41" rx="27" ry="10" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.2"/>
    <path d="M16 40 C19 25 61 25 64 40 Z" fill="${riceBase}" stroke="#C8B998" stroke-width="0.9"/>
    <ellipse cx="40" cy="40" rx="23" ry="8" fill="${riceBase}"/>
    ${toppings}
  `);
}

function renderNoodlesSvg(spec: Extract<DishSpec, { kind: 'noodles' }>): string {
  const strandColor =
    spec.variant === 'singapuri'
      ? '#E5B223'
      : spec.variant === 'hakka'
        ? '#EED58C'
        : '#D1A054';

  const extras =
    spec.variant === 'paneer'
      ? `<rect x="29" y="32" width="7" height="6.5" rx="1" fill="#FFF8E6" stroke="#9C6825" stroke-width="0.8"/>
         <rect x="44" y="35" width="7" height="6.5" rx="1" fill="#FFF8E6" stroke="#9C6825" stroke-width="0.8"/>`
      : spec.variant === 'mushroom'
        ? `<path d="M27 36 C27 30 36 30 36 36 Z" fill="#EFE4D2" stroke="#6E533E" stroke-width="0.8"/>
           <path d="M44 38 C44 32 53 32 53 38 Z" fill="#EFE4D2" stroke="#6E533E" stroke-width="0.8"/>`
        : spec.variant === 'singapuri'
          ? `<path d="M28 36 Q33 32 37 36" fill="none" stroke="#B61C12" stroke-width="1.8"/>
             <circle cx="47" cy="36" r="1.4" fill="#FFFDF7"/>`
          : '';

  return wrapSvg(`
    <line x1="48" y1="19" x2="66" y2="11" stroke="#6E4420" stroke-width="2" stroke-linecap="round"/>
    <line x1="50" y1="23" x2="67" y2="17" stroke="#6E4420" stroke-width="2" stroke-linecap="round"/>
    <path d="M13 42 C13 62 24 68 40 68 C56 68 67 62 67 42 Z" fill="#B3261E" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="42" rx="27" ry="10" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.2"/>
    <path d="M17 41 C20 26 60 26 63 41 Z" fill="${strandColor}"/>
    <g fill="none" stroke="#8F5D1C" stroke-width="1.2" stroke-linecap="round" opacity="0.65">
      <path d="M21 38 Q30 32 40 38 T58 37"/>
      <path d="M23 43 Q34 36 45 43 T57 42"/>
      <path d="M27 32 Q39 27 52 33"/>
    </g>
    <path d="M24 38 L31 35 M44 42 L53 40" stroke="#398F33" stroke-width="2" stroke-linecap="round"/>
    <path d="M35 34 L42 32" stroke="#E26426" stroke-width="1.8" stroke-linecap="round"/>
    ${extras}
  `);
}

function renderChineseSnackSvg(spec: Extract<DishSpec, { kind: 'chinese-snack' }>): string {
  if (spec.variant === 'kfc-momo') {
    return wrapSvg(`
      <ellipse cx="40" cy="45" rx="31" ry="23" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
      <g fill="#DE8828" stroke="#7E3E0B" stroke-width="1.1">
        <path d="M20 46 Q28 29 36 46 Q28 52 20 46 Z"/>
        <path d="M32 38 Q40 22 48 38 Q40 44 32 38 Z"/>
        <path d="M40 49 Q48 33 56 49 Q48 54 40 49 Z"/>
      </g>
      <circle cx="57" cy="52" r="7" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
      <circle cx="57" cy="52" r="5.3" fill="#C42516"/>
    `);
  }
  if (spec.variant === 'veg-spring-roll' || spec.variant === 'paneer-spring-roll') {
    const isPaneer = spec.variant === 'paneer-spring-roll';
    return wrapSvg(`
      <ellipse cx="40" cy="45" rx="31" ry="23" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
      <g transform="rotate(-24 33 41)">
        <rect x="17" y="34" width="32" height="12" rx="4" fill="#D58E35" stroke="#7A440E" stroke-width="1.1"/>
        <ellipse cx="48" cy="40" rx="3.2" ry="5.5" fill="${isPaneer ? '#FFF7E0' : '#4C8D32'}" stroke="#7A440E" stroke-width="0.8"/>
      </g>
      <g transform="rotate(16 44 50)">
        <rect x="26" y="44" width="31" height="12" rx="4" fill="#E39E42" stroke="#7A440E" stroke-width="1.1"/>
        <ellipse cx="27" cy="50" rx="3.2" ry="5.5" fill="${isPaneer ? '#FFF7E0' : '#E26224'}" stroke="#7A440E" stroke-width="0.8"/>
      </g>
      <circle cx="57" cy="30" r="6.5" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
      <circle cx="57" cy="30" r="4.8" fill="#C92E1C"/>
    `);
  }
  if (spec.variant === 'potato-chips') {
    return wrapSvg(`
      <ellipse cx="40" cy="46" rx="30" ry="22" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
      <g fill="#F2C249" stroke="#9B6E14" stroke-width="1">
        <ellipse cx="32" cy="44" rx="11" ry="7" transform="rotate(-15 32 44)"/>
        <ellipse cx="47" cy="42" rx="11" ry="7" transform="rotate(20 47 42)"/>
        <ellipse cx="39" cy="36" rx="10" ry="6.5" transform="rotate(5 39 36)"/>
        <ellipse cx="39" cy="49" rx="11" ry="6.5" transform="rotate(-5 39 49)"/>
      </g>
      <circle cx="57" cy="53" r="6.5" fill="#FFFDF7" stroke="#5A483A" stroke-width="1"/>
      <circle cx="57" cy="53" r="4.8" fill="#C92A1E"/>
    `);
  }
  if (spec.variant === 'potato-chilli' || spec.variant === 'potato-honey-chilli') {
    const isHoney = spec.variant === 'potato-honey-chilli';
    return wrapSvg(`
      <ellipse cx="40" cy="44" rx="30" ry="23" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
      <ellipse cx="40" cy="44" rx="24" ry="17" fill="${isHoney ? '#C83B1A' : '#B32E18'}"/>
      <g fill="${isHoney ? '#E96F24' : '#E1882E'}" stroke="#6C1A0B" stroke-width="0.9">
        <rect x="23" y="38" width="16" height="5" rx="1.5" transform="rotate(-22 31 40)"/>
        <rect x="35" y="34" width="17" height="5" rx="1.5" transform="rotate(18 43 36)"/>
        <rect x="28" y="47" width="17" height="5" rx="1.5" transform="rotate(12 36 49)"/>
        <rect x="41" y="44" width="15" height="5" rx="1.5" transform="rotate(-28 48 46)"/>
      </g>
      <circle cx="29" cy="35" r="2" fill="#378B2E"/><circle cx="52" cy="49" r="2" fill="#378B2E"/>
      ${
        isHoney
          ? `<g fill="#FFF7DE">
               <circle cx="31" cy="39" r="1"/><circle cx="42" cy="36" r="1"/>
               <circle cx="38" cy="49" r="1"/><circle cx="48" cy="45" r="1"/>
             </g>`
          : ''
      }
    `);
  }
  if (spec.variant === 'baby-corn') {
    return wrapSvg(`
      <ellipse cx="40" cy="44" rx="30" ry="23" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
      <ellipse cx="40" cy="44" rx="24" ry="17" fill="#A62B16"/>
      <g fill="#F0B93A" stroke="#7A480D" stroke-width="0.9">
        <path d="M23 48 L35 32 L38 35 L27 50 Z"/>
        <path d="M35 46 L48 31 L51 34 L38 49 Z"/>
        <path d="M43 52 L56 38 L58 41 L46 54 Z"/>
      </g>
      <circle cx="28" cy="36" r="2.2" fill="#388A2F"/><circle cx="51" cy="50" r="2.2" fill="#388A2F"/>
    `);
  }
  if (spec.variant === 'veg-manchurian' || spec.variant === 'paneer-manchurian') {
    const isPaneer = spec.variant === 'paneer-manchurian';
    return wrapSvg(`
      <ellipse cx="40" cy="44" rx="30" ry="23" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
      <ellipse cx="40" cy="44" rx="24" ry="17" fill="#4D1B0F"/>
      ${
        isPaneer
          ? `<g fill="#C66E2E" stroke="#2D0C06" stroke-width="0.9">
               <rect x="24" y="34" width="10" height="9" rx="1.5"/>
               <rect x="42" y="33" width="10" height="9" rx="1.5"/>
               <rect x="33" y="44" width="11" height="9" rx="1.5"/>
               <rect x="47" y="44" width="9" height="8" rx="1.5"/>
             </g>`
          : `<g fill="#8C421C" stroke="#2D0C06" stroke-width="0.9">
               <circle cx="29" cy="39" r="5.5"/><circle cx="47" cy="37" r="5.5"/>
               <circle cx="38" cy="48" r="5.8"/><circle cx="51" cy="47" r="5"/>
             </g>`
      }
      <g fill="#429E38">
        <circle cx="34" cy="36" r="1.5"/><circle cx="44" cy="43" r="1.5"/><circle cx="28" cy="48" r="1.4"/>
      </g>
    `);
  }
  // paneer-chilli
  return wrapSvg(`
    <ellipse cx="40" cy="44" rx="30" ry="23" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="44" rx="24" ry="17" fill="#7D2314"/>
    <g fill="#F4DCAA" stroke="#53170A" stroke-width="0.9">
      <rect x="24" y="34" width="9.5" height="8.5" rx="1.3"/>
      <rect x="44" y="33" width="9.5" height="8.5" rx="1.3"/>
      <rect x="34" y="44" width="10" height="8.5" rx="1.3"/>
    </g>
    <rect x="35" y="33" width="6" height="5" fill="#3B8E31"/>
    <rect x="24" y="45" width="6" height="5" fill="#3B8E31"/>
    <rect x="48" y="45" width="6" height="5" fill="#D9361F"/>
  `);
}

function renderRotiSvg(spec: Extract<DishSpec, { kind: 'roti' }>): string {
  if (spec.variant === 'rumali') {
    return wrapSvg(`
      <ellipse cx="40" cy="44" rx="31" ry="24" fill="#B3261E" stroke="#1E1612" stroke-width="1.3"/>
      <path d="M18 52 L40 20 L62 52 Z" fill="#FAF0D8" stroke="#9D835B" stroke-width="1.1"/>
      <path d="M24 54 L44 26 L60 54 Z" fill="#F2E2BF" stroke="#9D835B" stroke-width="1"/>
      <circle cx="40" cy="40" r="1.2" fill="#A68251" opacity="0.5"/>
    `);
  }
  if (spec.variant === 'tawa') {
    return wrapSvg(`
      <circle cx="40" cy="41" r="27" fill="#E3C48A" stroke="#7A5222" stroke-width="1.3"/>
      <circle cx="38" cy="39" r="24" fill="#ECD099" stroke="#8C6230" stroke-width="0.9"/>
      <g fill="#6E4116" opacity="0.72">
        <circle cx="29" cy="33" r="2.2"/><circle cx="47" cy="31" r="1.8"/>
        <circle cx="42" cy="44" r="2.5"/><circle cx="28" cy="47" r="2"/>
        <circle cx="51" cy="45" r="1.8"/>
      </g>
    `);
  }
  if (spec.variant === 'laccha') {
    return wrapSvg(`
      <circle cx="40" cy="41" r="27" fill="#D59A46" stroke="#784712" stroke-width="1.3"/>
      <g fill="none" stroke="#8F5517" stroke-width="1.6">
        <circle cx="40" cy="41" r="22"/><circle cx="40" cy="41" r="16"/>
        <circle cx="40" cy="41" r="10"/><circle cx="40" cy="41" r="4.5"/>
      </g>
      <rect x="35" y="36" width="9" height="8" rx="1.2" fill="#FFE066" stroke="#B68416" stroke-width="0.8"/>
    `);
  }
  const stuffingColor =
    spec.variant === 'aloo'
      ? '#EBBA42'
      : spec.variant === 'paneer'
        ? '#FFF7E0'
        : '#D88535';
  const stuffingAccent =
    spec.variant === 'veg'
      ? `<circle cx="43" cy="41" r="2" fill="#3B8F33"/><circle cx="48" cy="43" r="1.8" fill="#E04E25"/>`
      : `<circle cx="44" cy="41" r="1.3" fill="#2F7D2A"/>`;

  return wrapSvg(`
    <polygon points="40,14 66,41 40,67 14,41" fill="#D79B45" stroke="#784712" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M37 32 L54 41 L39 50 Z" fill="${stuffingColor}" stroke="#8B561B" stroke-width="0.9"/>
    ${stuffingAccent}
    <rect x="28" y="36" width="8" height="7" rx="1" fill="#FFE066" stroke="#B68416" stroke-width="0.8"/>
  `);
}

function renderRiceSvg(spec: Extract<DishSpec, { kind: 'rice-dish' }>): string {
  const isBiryani = spec.style.startsWith('biryani');
  const baseFill =
    spec.style === 'navratan'
      ? '#F7DDA0'
      : isBiryani
        ? '#F4D98B'
        : '#FFFDF7';

  let garnish = '';
  if (spec.style === 'zeera') {
    garnish = `<g fill="#3E2514">
      <ellipse cx="31" cy="35" rx="1.8" ry="0.7" transform="rotate(-30 31 35)"/>
      <ellipse cx="44" cy="34" rx="1.8" ry="0.7" transform="rotate(25 44 34)"/>
      <ellipse cx="38" cy="41" rx="1.8" ry="0.7" transform="rotate(-10 38 41)"/>
      <ellipse cx="50" cy="40" rx="1.8" ry="0.7" transform="rotate(40 50 40)"/>
      <ellipse cx="29" cy="42" rx="1.8" ry="0.7" transform="rotate(15 29 42)"/>
    </g>
    <circle cx="41" cy="36" r="1.8" fill="#35852D"/>`;
  } else if (spec.style === 'mattar') {
    garnish = `<g fill="#459735" stroke="#245C1A" stroke-width="0.5">
      <circle cx="29" cy="36" r="2.5"/><circle cx="38" cy="33" r="2.5"/>
      <circle cx="48" cy="38" r="2.5"/><circle cx="35" cy="42" r="2.5"/>
      <circle cx="45" cy="43" r="2.3"/>
    </g>`;
  } else if (spec.style === 'veg') {
    garnish = `<circle cx="30" cy="36" r="2.3" fill="#459735"/><circle cx="47" cy="37" r="2.3" fill="#459735"/>
      <rect x="37" y="33" width="4.5" height="4" fill="#E36224"/>
      <rect x="34" y="40" width="4.5" height="4" fill="#E36224"/>`;
  } else if (spec.style === 'navratan') {
    garnish = `<circle cx="30" cy="36" r="2.2" fill="#459735"/>
      <circle cx="46" cy="35" r="2.1" fill="#C92B2B"/>
      <ellipse cx="38" cy="33" rx="3" ry="1.6" fill="#F2D8A3" stroke="#9B7533" stroke-width="0.5"/>
      <circle cx="43" cy="42" r="2" fill="#9E5617"/>
      <rect x="31" y="40" width="4.5" height="4" fill="#FFFDF7"/>`;
  } else if (spec.style === 'paneer') {
    garnish = `<rect x="29" y="33" width="6.5" height="6" rx="1" fill="#F7D991" stroke="#A16A20" stroke-width="0.7"/>
      <rect x="44" y="35" width="6.5" height="6" rx="1" fill="#F7D991" stroke="#A16A20" stroke-width="0.7"/>
      <circle cx="38" cy="42" r="2" fill="#459735"/>`;
  } else if (isBiryani) {
    const centerTopping =
      spec.style === 'biryani-paneer'
        ? `<rect x="34" y="34" width="8" height="7" rx="1" fill="#E39738" stroke="#7A3C0E" stroke-width="0.8"/>`
        : spec.style === 'biryani-mushroom'
          ? `<path d="M33 39 C33 32 43 32 43 39 Z" fill="#C49A74" stroke="#5B3A21" stroke-width="0.8"/>`
          : `<circle cx="36" cy="37" r="2.5" fill="#459735"/><rect x="41" y="35" width="4.5" height="4" fill="#E36224"/>`;
    garnish = `
      <path d="M23 39 C31 33 48 33 55 39" fill="none" stroke="#FFFDF8" stroke-width="3" opacity="0.7"/>
      <path d="M27 35 Q39 42 52 35" fill="none" stroke="#7D3B14" stroke-width="2" stroke-linecap="round"/>
      ${centerTopping}
      <ellipse cx="45" cy="32" rx="3" ry="1.5" fill="#2F7E29"/>
    `;
  }

  return wrapSvg(`
    <path d="M14 42 C14 62 25 68 40 68 C55 68 66 62 66 42 Z" fill="#17594A" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="42" rx="26" ry="9.5" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.2"/>
    <path d="M17 41 C20 24 60 24 63 41 Z" fill="${baseFill}" stroke="#D1C2A4" stroke-width="0.9"/>
    ${garnish}
  `);
}

function renderRaitaSvg(spec: Extract<DishSpec, { kind: 'raita' }>): string {
  let toppings = '';
  if (spec.variant === 'boondi') {
    toppings = `<g fill="#DE8E28" stroke="#9C5D11" stroke-width="0.5">
      <circle cx="30" cy="38" r="2.2"/><circle cx="37" cy="35" r="2.3"/><circle cx="46" cy="36" r="2.2"/>
      <circle cx="51" cy="41" r="2.1"/><circle cx="34" cy="43" r="2.3"/><circle cx="43" cy="43" r="2.2"/>
      <circle cx="27" cy="42" r="2"/>
    </g>
    <ellipse cx="40" cy="39" rx="2.8" ry="1.4" fill="#35862D"/>`;
  } else if (spec.variant === 'mix') {
    toppings = `<circle cx="31" cy="38" r="2.2" fill="#479C35"/><circle cx="48" cy="41" r="2.2" fill="#479C35"/>
      <rect x="37" y="36" width="4" height="3.5" fill="#D93B2B"/>
      <rect x="43" y="42" width="4" height="3.5" fill="#D93B2B"/>
      <circle cx="34" cy="43" r="1.8" fill="#B5578B"/>`;
  } else if (spec.variant === 'pineapple') {
    toppings = `<g fill="#F5C831" stroke="#B88712" stroke-width="0.6">
      <polygon points="30,36 35,35 34,40 29,40"/>
      <polygon points="43,35 49,36 47,41 42,40"/>
      <polygon points="36,42 42,42 40,46 35,45"/>
    </g>
    <circle cx="40" cy="38" r="1.3" fill="#C92E1C"/>`;
  } else if (spec.variant === 'aloo') {
    toppings = `<g fill="#EBC56B" stroke="#9B7122" stroke-width="0.7">
      <rect x="29" y="36" width="6" height="5" rx="1"/>
      <rect x="43" y="36" width="6" height="5" rx="1"/>
      <rect x="36" y="42" width="6" height="5" rx="1"/>
    </g>
    <circle cx="39" cy="38" r="1.4" fill="#35862D"/>`;
  } else {
    toppings = `<path d="M29 40 Q40 36 51 40" fill="none" stroke="#E0D3BC" stroke-width="1.3" stroke-linecap="round"/>`;
  }

  return wrapSvg(`
    <path d="M16 42 C16 61 26 67 40 67 C54 67 64 61 64 42 Z" fill="#A55632" stroke="#1E1612" stroke-width="1.3"/>
    <ellipse cx="40" cy="42" rx="24" ry="10" fill="#FFFDF7" stroke="#1E1612" stroke-width="1.2"/>
    <ellipse cx="40" cy="41.5" rx="20.5" ry="8" fill="#FAF5EA"/>
    ${toppings}
  `);
}

function renderDrinkSvg(spec: Extract<DishSpec, { kind: 'drink' }>): string {
  if (spec.variant === 'water') {
    return wrapSvg(`
      <rect x="35" y="10" width="10" height="6" rx="1.5" fill="#1D6EB8" stroke="#1E1612" stroke-width="1.1"/>
      <path d="M35 16 L30 24 L30 66 Q30 70 34 70 L46 70 Q50 70 50 66 L50 24 L45 16 Z" fill="#D5EEFA" stroke="#1D6EB8" stroke-width="1.3"/>
      <rect x="30" y="34" width="20" height="14" fill="#2382D4"/>
      <path d="M32 39 Q40 36 48 39" fill="none" stroke="#FFFDF7" stroke-width="1.4"/>
      <line x1="34" y1="26" x2="34" y2="63" stroke="#FFFFFF" stroke-width="1.5" opacity="0.7"/>
    `);
  }
  if (spec.variant === 'cold-drink') {
    return wrapSvg(`
      <!-- Soda Bottle + Glass -->
      <rect x="23" y="11" width="7" height="4.5" rx="1" fill="#B3261E" stroke="#1E1612" stroke-width="1"/>
      <path d="M23 15.5 L19 25 L19 66 Q19 69 22 69 L31 69 Q34 69 34 66 L34 25 L30 15.5 Z" fill="#3B1A14" stroke="#1E1612" stroke-width="1.2"/>
      <rect x="19" y="34" width="15" height="11" fill="#C9281D"/>
      <path d="M40 31 L43 68 L59 68 L62 31 Z" fill="#E8E4DE" stroke="#1E1612" stroke-width="1.2"/>
      <path d="M41.5 38 L44 66 L58 66 L60.5 38 Z" fill="#461E16"/>
      <rect x="45" y="40" width="5" height="5" rx="1" fill="#FFFDF7" opacity="0.75"/>
      <rect x="51" y="43" width="5" height="5" rx="1" fill="#FFFDF7" opacity="0.75"/>
    `);
  }
  if (spec.variant === 'lassi') {
    return wrapSvg(`
      <path d="M24 23 L29 68 L51 68 L56 23 Z" fill="#C28144" stroke="#1E1612" stroke-width="1.3"/>
      <ellipse cx="40" cy="24" rx="16" ry="5" fill="#FFFDF8" stroke="#1E1612" stroke-width="1.1"/>
      <path d="M27 24 C30 15 50 15 53 24 Z" fill="#FFFDF8"/>
      <circle cx="36" cy="21" r="1.4" fill="#4C9C35"/><circle cx="44" cy="22" r="1.4" fill="#4C9C35"/>
      <line x1="39" y1="18" x2="43" y2="21" stroke="#D9531E" stroke-width="1.1"/>
    `);
  }
  const isSoda = spec.variant === 'neebu-soda';
  return wrapSvg(`
    <line x1="48" y1="10" x2="43" y2="34" stroke="#B3261E" stroke-width="2" stroke-linecap="round"/>
    <path d="M26 24 L30 68 L50 68 L54 24 Z" fill="#EDF6F9" stroke="#1E1612" stroke-width="1.3"/>
    <path d="M27.5 32 L31 66 L49 66 L52.5 32 Z" fill="${isSoda ? '#D8F1F5' : '#F4EB9C'}"/>
    <circle cx="52" cy="24" r="6.5" fill="${isSoda ? '#7EC845' : '#F5D53B'}" stroke="#1E1612" stroke-width="1"/>
    <rect x="34" y="38" width="6" height="6" rx="1" fill="#FFFFFF" opacity="0.8"/>
    <rect x="41" y="46" width="5.5" height="5.5" rx="1" fill="#FFFFFF" opacity="0.8"/>
    ${
      isSoda
        ? `<circle cx="36" cy="54" r="1.2" fill="#FFFFFF"/><circle cx="44" cy="39" r="1.2" fill="#FFFFFF"/><circle cx="39" cy="60" r="1.2" fill="#FFFFFF"/>`
        : `<ellipse cx="35" cy="34" rx="3" ry="1.6" fill="#32872C"/>`
    }
  `);
}

const THUMBNAIL_CACHE = new Map<string, string>();

export function getDishThumbnailUrl(
  itemId: string,
  dishName: string,
  categoryId: string
): string {
  const cacheKey = `${itemId}::${dishName}::${categoryId}`;
  const cached = THUMBNAIL_CACHE.get(cacheKey);
  if (cached) return cached;

  const spec = DISH_SPECS[itemId] ?? inferSpecForCustomDish(dishName, categoryId);
  let svg = '';
  switch (spec.kind) {
    case 'thali':
      svg = renderThaliSvg();
      break;
    case 'curry':
      svg = renderCurrySvg(spec);
      break;
    case 'snack':
      svg = renderSnackSvg(spec);
      break;
    case 'roll':
      svg = renderRollSvg(spec);
      break;
    case 'fried-rice':
      svg = renderFriedRiceSvg(spec);
      break;
    case 'noodles':
      svg = renderNoodlesSvg(spec);
      break;
    case 'chinese-snack':
      svg = renderChineseSnackSvg(spec);
      break;
    case 'roti':
      svg = renderRotiSvg(spec);
      break;
    case 'rice-dish':
      svg = renderRiceSvg(spec);
      break;
    case 'raita':
      svg = renderRaitaSvg(spec);
      break;
    case 'drink':
      svg = renderDrinkSvg(spec);
      break;
  }

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  THUMBNAIL_CACHE.set(cacheKey, dataUrl);
  return dataUrl;
}
