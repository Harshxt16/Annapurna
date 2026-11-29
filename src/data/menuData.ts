export interface MenuItem {
  id: string;
  n: string;
  h?: number;
  f?: number;
  p?: number;
  price_note?: string;
  desc?: string;
  approx?: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  subtitle: string;
  accentColor: 'sindoor' | 'peacock' | 'neel' | 'haldi';
  items: MenuItem[];
}

export const RESTAURANT_INFO = {
  restaurant: 'Annapurna Restaurant',
  location: 'H Pocket, Sarita Vihar, Delhi',
  currency: 'INR',
  free_home_delivery: true,
};

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'special',
    name: 'Special',
    subtitle: 'Complete house meal plate',
    accentColor: 'sindoor',
    items: [
      {
        id: 'special-veg-deluxe-thali',
        n: 'Veg Deluxe Thali',
        p: 210,
        desc: 'Paneer/Chaap + Mix Veg + Dal + Raita + Rice + Tawa Roti/2 Rumali Roti + Sweet + Papad + Achar + Salad',
      },
    ],
  },
  {
    id: 'indian-curry',
    name: 'Indian Curry',
    subtitle: 'Slow-simmered paneer, kofta & homestyle dals',
    accentColor: 'sindoor',
    items: [
      { id: 'ic-kadhai-paneer', n: 'Kadhai Paneer', h: 130, f: 230 },
      { id: 'ic-paneer-mater-bhujia', n: 'Paneer Mater Bhujia', h: 140, f: 250 },
      { id: 'ic-paneer-tikka-masala', n: 'Paneer Tikka Masala', h: 130, f: 230 },
      { id: 'ic-shahi-paneer', n: 'Shahi Paneer', h: 140, f: 230, approx: true },
      { id: 'ic-paneer-butter-masala', n: 'Paneer Butter Masala', h: 140, f: 250 },
      { id: 'ic-malai-kofta', n: 'Malai Kofta', h: 120, f: 230 },
      { id: 'ic-mushroom-mater', n: 'Mushroom Mater', h: 120, f: 230 },
      { id: 'ic-mix-veg', n: 'Mix Veg', h: 99, f: 179 },
      { id: 'ic-mater-paneer', n: 'Mater Paneer', h: 110, f: 199 },
      { id: 'ic-paneer-lawabdar', n: 'Paneer Lawabdar', h: 130, f: 250 },
      { id: 'ic-kothmeri-paneer', n: 'Kothmeri Paneer', h: 120, f: 230 },
      { id: 'ic-palak-paneer', n: 'Palak Paneer', h: 110, f: 199, approx: true },
      { id: 'ic-kali-mirch-paneer', n: 'Kali Mirch Paneer', h: 140, f: 250 },
      { id: 'ic-dum-aloo-kashmiri', n: 'Dum Aloo Kashmiri', h: 110, f: 199 },
      { id: 'ic-zeera-aloo', n: 'Zeera Aloo', h: 99, f: 179 },
      { id: 'ic-dal-makhani', n: 'Dal Makhani', h: 120, f: 230 },
      { id: 'ic-rajma-masala', n: 'Rajma Masala', h: 110, f: 199 },
      { id: 'ic-dal-tadka', n: 'Dal Tadka', h: 110, f: 199 },
      { id: 'ic-channa-masala', n: 'Channa Masala', h: 110, f: 199 },
      { id: 'ic-pindi-channa', n: 'Pindi Channa', h: 110, f: 199 },
    ],
  },
  {
    id: 'soya-chaap-curry',
    name: 'Soya Chaap Curry',
    subtitle: 'Rich gravies cooked with tandoor-roasted chaap',
    accentColor: 'haldi',
    items: [
      { id: 'scc-kothmeri-chaap', n: 'Kothmeri Chaap', h: 120, f: 220 },
      { id: 'scc-lawabdar-chaap', n: 'Lawabdar Chaap', h: 140, f: 250 },
      { id: 'scc-haryali-chaap', n: 'Haryali Chaap', h: 120, f: 220 },
      { id: 'scc-chaap-tikka-masala', n: 'Chaap Tikka Masala', h: 120, f: 220 },
      { id: 'scc-kadhai-chaap', n: 'Kadhai Chaap', h: 120, f: 220 },
      { id: 'scc-shahi-chaap', n: 'Shahi Chaap', h: 120, f: 230 },
      { id: 'scc-kali-mirch-chaap', n: 'Kali Mirch Chaap', h: 120, f: 230 },
      { id: 'scc-chaap-butter-masala', n: 'Chaap Butter Masala', h: 120, f: 230 },
      { id: 'scc-chaap-keema-mater', n: 'Chaap Keema Mater', h: 120, f: 230 },
      { id: 'scc-tawa-chaap', n: 'Tawa Chaap', h: 140, f: 250 },
    ],
  },
  {
    id: 'veg-snacks',
    name: 'Veg Snacks',
    subtitle: 'Charcoal-grilled chaap, paneer tikka & starters',
    accentColor: 'peacock',
    items: [
      { id: 'vs-malai-chaap', n: 'Malai Chaap', h: 90, f: 150 },
      { id: 'vs-masala-chaap', n: 'Masala Chaap', h: 80, f: 140 },
      { id: 'vs-haryali-chaap', n: 'Haryali Chaap', h: 90, f: 150 },
      { id: 'vs-achari-chaap', n: 'Achari Chaap', h: 90, f: 150 },
      { id: 'vs-afghani-chaap', n: 'Afghani Chaap', h: 100, f: 160 },
      { id: 'vs-malai-staffed-chaap', n: 'Malai Staffed Chaap', h: 90, f: 150 },
      { id: 'vs-masala-staffed-chaap', n: 'Masala Staffed Chaap', h: 90, f: 150 },
      { id: 'vs-kfc-chaap', n: 'KFC Chaap', h: 90, f: 150 },
      { id: 'vs-malai-paneer-tikka', n: 'Malai Paneer Tikka', h: 80, f: 140 },
      { id: 'vs-masala-paneer-tikka', n: 'Masala Paneer Tikka', h: 90, f: 150 },
      { id: 'vs-haryali-paneer-tikka', n: 'Haryali Paneer Tikka', h: 90, f: 150 },
      { id: 'vs-achari-paneer-tikka', n: 'Achari Paneer Tikka', h: 90, f: 150 },
      { id: 'vs-mushroom-tikka', n: 'Mushroom Tikka', h: 90, f: 150 },
    ],
  },
  {
    id: 'veg-snacks-rolls',
    name: 'Veg Snacks Rolls',
    subtitle: 'Wrapped warm in soft rumali roti with mint chutney',
    accentColor: 'neel',
    items: [
      { id: 'vsr-malai-chaap-roll', n: 'Malai Chaap Roll', h: 110, f: 190 },
      { id: 'vsr-masala-chaap-roll', n: 'Masala Chaap Roll', h: 100, f: 180 },
      { id: 'vsr-haryali-chaap-roll', n: 'Haryali Chaap Roll', h: 110, f: 190 },
      { id: 'vsr-achari-chaap-roll', n: 'Achari Chaap Roll', h: 110, f: 190 },
      { id: 'vsr-afghani-chaap-roll', n: 'Afghani Chaap Roll', h: 120, f: 200 },
      { id: 'vsr-malai-staffed-roll', n: 'Malai Staffed Roll', h: 110, f: 190 },
      { id: 'vsr-masala-staffed-roll', n: 'Masala Staffed Roll', h: 100, f: 180 },
      { id: 'vsr-malai-paneer-tikka-roll', n: 'Malai Paneer Tikka Roll', h: 110, f: 190 },
      { id: 'vsr-masala-paneer-tikka-roll', n: 'Masala Paneer Tikka Roll', h: 100, f: 180 },
      { id: 'vsr-haryali-paneer-tikka-roll', n: 'Haryali Paneer Tikka Roll', h: 100, f: 180 },
      { id: 'vsr-mushroom-tikka-roll', n: 'Mushroom Tikka Roll', h: 110, f: 190 },
    ],
  },
  {
    id: 'chinese',
    name: 'Chinese',
    subtitle: 'Wok-tossed fried rice, chowmein & momos',
    accentColor: 'sindoor',
    items: [
      { id: 'ch-veg-fried-rice', n: 'Veg Fried Rice', h: 80, f: 120 },
      { id: 'ch-veg-chilli-garlic-fried-rice', n: 'Veg Chilli Garlic Fried Rice', h: 99, f: 150 },
      { id: 'ch-paneer-fried-rice', n: 'Paneer Fried Rice', h: 120, f: 180 },
      { id: 'ch-schezwan-fried-rice', n: 'Schezwan Fried Rice (Paneer/Veg)', h: 150, f: 199 },
      { id: 'ch-haka-noodles', n: 'Haka Noodles', h: 110, f: 160 },
      { id: 'ch-veg-chowmein', n: 'Veg Chowmein', h: 80, f: 120 },
      { id: 'ch-veg-singapuri-chowmein', n: 'Veg Singapuri Chowmein', h: 99, f: 160 },
      { id: 'ch-veg-paneer-chowmein', n: 'Veg Paneer Chowmein', h: 120, f: 160 },
      { id: 'ch-veg-mushroom-chowmein', n: 'Veg Mushroom Chowmein', h: 120, f: 160 },
      { id: 'ch-kfc-momo', n: 'KFC Momo (4pcs / 8pcs)', h: 80, f: 149 },
    ],
  },
  {
    id: 'veg-chinese-snacks',
    name: 'Veg Chinese Snacks',
    subtitle: 'Crispy rolls, chilli paneer & manchurian',
    accentColor: 'neel',
    items: [
      { id: 'vcs-veg-spring-roll', n: 'Veg Spring Roll', h: 120, f: 230 },
      { id: 'vcs-paneer-spring-roll', n: 'Paneer Spring Roll', h: 140, f: 250 },
      { id: 'vcs-potato-chips', n: 'Potato Chips', p: 70 },
      { id: 'vcs-potato-chilli', n: 'Potato Chilli', h: 90, f: 130 },
      { id: 'vcs-potato-honey-chilli', n: 'Potato Honey Chilli', h: 110, f: 140 },
      { id: 'vcs-paneer-chilli', n: 'Paneer Chilli (Dry/Gravy)', h: 170, f: 270 },
      { id: 'vcs-veg-manchurian', n: 'Veg Manchurian (Dry/Gravy)', h: 150, f: 250 },
      { id: 'vcs-paneer-manchurian', n: 'Paneer Manchurian (Dry/Gravy)', h: 180, f: 280 },
      { id: 'vcs-baby-corn-crispy', n: 'Baby Corn Crispy', h: 120, f: 210 },
    ],
  },
  {
    id: 'roti',
    name: 'Roti',
    subtitle: 'Hand-rolled tawa, rumali & stuffed parathas',
    accentColor: 'haldi',
    items: [
      { id: 'rt-tawa-roti', n: 'Tawa Roti', p: 10 },
      { id: 'rt-rumali-roti', n: 'Rumali Roti', p: 10 },
      { id: 'rt-laccha-paratha', n: 'Laccha Paratha', p: 20 },
      { id: 'rt-aloo-paratha', n: 'Aloo Paratha', p: 40 },
      { id: 'rt-veg-mix-paratha', n: 'Veg Mix Paratha', p: 40 },
      { id: 'rt-paneer-paratha', n: 'Paneer Paratha', p: 60 },
    ],
  },
  {
    id: 'rice',
    name: 'Rice',
    subtitle: 'Fragrant basmati pulao & dum-style veg biryani',
    accentColor: 'peacock',
    items: [
      { id: 'rc-plain-rice', n: 'Plain Rice', h: 79, f: 120 },
      { id: 'rc-zeera-rice', n: 'Zeera Rice', h: 99, f: 140 },
      { id: 'rc-mattar-pulao', n: 'Mattar Pulao', h: 110, f: 150 },
      { id: 'rc-veg-pulao', n: 'Veg Pulao', h: 110, f: 150 },
      { id: 'rc-nav-ratan-pulao', n: 'Nav Ratan Pulao', h: 199, f: 250 },
      { id: 'rc-paneer-pulao', n: 'Paneer Pulao', h: 120, f: 160 },
      { id: 'rc-veg-biryani', n: 'Veg Biryani', h: 130, f: 170 },
      { id: 'rc-paneer-biryani', n: 'Paneer Biryani', h: 140, f: 180 },
      { id: 'rc-mushroom-biryani', n: 'Mushroom Biryani', h: 140, f: 180 },
    ],
  },
  {
    id: 'raita',
    name: 'Raita',
    subtitle: 'Fresh churned curd with roasted cumin',
    accentColor: 'peacock',
    items: [
      { id: 'ra-plain-dahi', n: 'Plain Dahi', h: 60, f: 99 },
      { id: 'ra-boondi-raita', n: 'Boondi Raita', h: 70, f: 110 },
      { id: 'ra-mix-raita', n: 'Mix Raita', h: 79, f: 120 },
      { id: 'ra-pineapple-raita', n: 'Pineapple Raita', h: 99, f: 140 },
      { id: 'ra-aloo-raita', n: 'Aloo Raita', h: 70, f: 110 },
    ],
  },
  {
    id: 'drinks',
    name: 'Drinks',
    subtitle: 'Fresh shikanji, salted & sweet lassi',
    accentColor: 'neel',
    items: [
      { id: 'dr-cold-drinks', n: 'Cold Drinks', price_note: 'On MRP' },
      { id: 'dr-water-bottle', n: 'Water Bottle', price_note: 'On MRP' },
      { id: 'dr-neebu-pani', n: 'Neebu Pani (Sweet/Salt)', p: 20 },
      { id: 'dr-neebu-soda', n: 'Neebu Soda (Sweet/Salt)', p: 40 },
      { id: 'dr-lassi', n: 'Lassi (Sweet/Salt)', p: 50 },
    ],
  },
];
