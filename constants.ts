
import { MenuItem, Store } from './types';

export const STORES: Store[] = [
  {
    id: 's-tpe',
    name: '縣府點餐 - 台北總店',
    location: '台北市信義區',
    orderStartTime: '09:00',
    orderCloseTime: '17:00',
    menuItemIds: ['m1', 'm2', 's1', 'd1', 'des1'],
    adminPassword: 'admin123'
  },
  {
    id: 's-txg',
    name: '縣府點餐 - 台中分部',
    location: '台中市西屯區',
    orderStartTime: '09:00',
    orderCloseTime: '17:00',
    menuItemIds: ['m1', 'm3', 's2', 'd2', 'des1'],
    adminPassword: 'admin456'
  },
  {
    id: 's-khh',
    name: '縣府點餐 - 高雄辦公室',
    location: '高雄市左營區',
    orderStartTime: '09:00',
    orderCloseTime: '17:00',
    menuItemIds: ['m2', 'm3', 's1', 's2', 'd1', 'd2'],
    adminPassword: 'admin789'
  }
];

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'm1',
    name: '打拋豬肉義大利麵餐盒',
    description: '經典泰式打拋豬與義大利細麵的火辣邂逅，附特製黃金蛋。',
    price: 180,
    category: 'main',
    image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
    tags: ['招牌', '泰義融合', '微辣'],
    maxQuantity: 10,
    isAvailable: true
  },
  {
    id: 'm2',
    name: '綠咖哩奶油燉飯餐盒',
    description: '濃郁泰式綠咖哩融入義大利燉飯技術，米粒吸飽椰奶香氣。',
    price: 220,
    category: 'main',
    image: 'https://images.unsplash.com/photo-1591814468923-9fb4d9efc862?auto=format&fit=crop&w=800&q=80',
    tags: ['推薦', '椰香'],
    isAvailable: true
  },
  {
    id: 'm3',
    name: '冬蔭功海鮮寬麵餐盒',
    description: '酸辣湯頭基底調製成濃縮醬汁，搭配新鮮大蝦與花枝。',
    price: 260,
    category: 'main',
    image: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=800&q=80',
    tags: ['主廚推薦', '海鮮'],
    maxQuantity: 5,
    isAvailable: true
  },
  {
    id: 's1',
    name: '青木瓜絲帕瑪森沙拉',
    description: '爽脆青木瓜絲撒上義大利帕瑪森起司，中西合璧的輕食選擇。',
    price: 120,
    category: 'side',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    tags: ['輕食', '清爽'],
    isAvailable: true
  },
  {
    id: 's2',
    name: '泰式香料酥炸小卷',
    description: '使用義式炸物手法，搭配特製泰式酸辣沾醬。',
    price: 160,
    category: 'side',
    image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80',
    tags: ['人氣', '炸物'],
    isAvailable: true
  },
  {
    id: 'd1',
    name: '泰式鴛鴦拿鐵',
    description: '經典泰奶與深焙濃縮咖啡的驚喜比例，義式靈魂泰式裝扮。',
    price: 110,
    category: 'drink',
    image: 'https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=800&q=80',
    tags: ['飲品', '特色'],
    isAvailable: true
  },
  {
    id: 'd2',
    name: '香茅檸檬氣泡水',
    description: '清新香茅氣息搭配沁涼氣泡，最適合解膩的輕盈飲品。',
    price: 90,
    category: 'drink',
    image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=800&q=80',
    tags: ['解膩', '低卡'],
    isAvailable: true
  },
  {
    id: 'des1',
    name: '榴槤提拉米蘇',
    description: '大膽選用泰國榴槤王代替馬斯卡蓬的部分基底，層次豐富。',
    price: 180,
    category: 'dessert',
    image: 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?auto=format&fit=crop&w=800&q=80',
    tags: ['限量', '極致口感'],
    maxQuantity: 3,
    isAvailable: true
  }
];

export const CATEGORIES = [
  { id: 'all', name: '全部', icon: 'fa-table-list' },
  { id: 'main', name: '特選餐盒', icon: 'fa-box-archive' },
  { id: 'side', name: '創意輕食', icon: 'fa-leaf' },
  { id: 'drink', name: '手作飲品', icon: 'fa-bottle-water' },
  { id: 'dessert', name: '異國甜點', icon: 'fa-cake-candles' }
];
