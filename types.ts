
export interface Store {
  id: string;
  name: string;
  location: string;
  orderStartTime: string; // HH:mm
  orderCloseTime: string; // HH:mm
  menuItemIds: string[]; // 該分店擁有的餐點 ID
  adminPassword?: string; // 分店專屬管理密碼
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'main' | 'side' | 'drink' | 'dessert';
  image: string;
  tags: string[];
  maxQuantity?: number;
  isAvailable?: boolean; // 是否開放供應
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  favorites: string[];
}

export interface CartItem extends MenuItem {
  quantity: number;
  note?: string;
}

export interface Order {
  id: string;
  storeId: string; // 關聯的分店 ID
  items: CartItem[];
  total: number;
  timestamp: Date;
  status: 'pending' | 'preparing' | 'completed' | 'cancelled';
  extension?: string;
}

export interface AISuggestion {
  recommendation: string;
  suggestedItemIds: string[];
  reason: string;
}
