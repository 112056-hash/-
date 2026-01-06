
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { MENU_ITEMS as INITIAL_MENU, CATEGORIES as INITIAL_CATEGORIES, STORES as INITIAL_STORES } from './constants';
import { MenuItem, CartItem, AISuggestion, Order, User, Store } from './types';
import { getMealSuggestion } from './services/geminiService';

// --- Utility Functions ---
const isWithinOrderTime = (start: string, end: string) => {
  const now = new Date();
  const currentStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  return currentStr >= start && currentStr <= end;
};

// --- Label Print Component ---
const OrderLabel: React.FC<{ order: Order | null; store: Store | null }> = ({ order, store }) => {
  if (!order || !store) return null;
  return (
    <div id="order-label-template" className="print-only hidden p-4 w-[80mm] bg-white text-black font-mono leading-tight">
      <div className="text-center border-b-2 border-black pb-2 mb-2">
        <h2 className="text-xl font-black">縣府點餐系統</h2>
        <p className="text-[10px] uppercase font-bold">Government Service Center</p>
      </div>
      <div className="mb-2">
        <div className="flex justify-between text-xs">
          <span>訂單編號:</span>
          <span className="font-bold">ORD-{order.id.slice(-6)}</span>
        </div>
        <div className="flex justify-between text-sm bg-black text-white px-1 my-1">
          <span className="font-bold">聯絡分機:</span>
          <span className="font-black text-lg">{order.extension || '未填寫'}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span>服務地點:</span>
          <span>{store.name}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span>時間:</span>
          <span>{new Date(order.timestamp).toLocaleString()}</span>
        </div>
      </div>
      <div className="border-b border-dashed border-black mb-2"></div>
      <div className="space-y-2 mb-2">
        {order.items.map((item, idx) => (
          <div key={idx} className="text-sm">
            <div className="flex justify-between">
              <span className="font-bold">{item.name} x{item.quantity}</span>
              <span>${item.price * item.quantity}</span>
            </div>
            {item.note && (
              <div className="text-xs bg-stone-100 p-1 mt-1 border-l-2 border-black italic">
                備註: {item.note}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="border-b border-dashed border-black mb-2"></div>
      <div className="flex justify-between text-lg font-black mb-4">
        <span>總金額:</span>
        <span>NT$ {order.total}</span>
      </div>
      <div className="text-center">
        <div className="bg-black h-8 w-full mb-1"></div>
        <p className="text-[10px] font-bold italic">感謝您的訂購，祝您工作順利！</p>
      </div>
    </div>
  );
};

// --- Header Component ---
const Header: React.FC<{ 
  cartCount: number; 
  onOpenCart: () => void; 
  isAdmin: boolean;
  onLogout: () => void;
  currentStore: Store | null;
  onSwitchStore: (store: Store) => void;
  stores: Store[];
}> = ({ cartCount, onOpenCart, isAdmin, onLogout, currentStore, onSwitchStore, stores }) => {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b-2 border-[#D4AF37] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between py-2">
        <div className="flex items-center space-x-6">
          <Link to="/" className="flex items-center space-x-3">
            <div className="bg-[#6F4E37] p-2 rounded-xl shadow-md transform -rotate-3">
              <i className="fas fa-building-columns text-[#D4AF37] text-2xl"></i>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black text-[#6F4E37] tracking-tighter leading-none">縣府點餐系統</span>
              <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-widest mt-1">Government Ordering System</span>
            </div>
          </Link>

          {!isAdminPath && stores.length > 0 && (
            <div className="relative hidden md:block">
              <button onClick={() => setShowStoreDropdown(!showStoreDropdown)} className="flex items-center space-x-2 bg-stone-50 px-4 py-2 rounded-full border border-stone-200 hover:border-[#D4AF37] transition-all">
                <i className="fas fa-location-dot text-[#6F4E37] text-xs"></i>
                <span className="text-sm font-black text-stone-700">{currentStore?.name || '選擇區域'}</span>
                <i className={`fas fa-chevron-down text-[10px] text-stone-400 transition-transform ${showStoreDropdown ? 'rotate-180' : ''}`}></i>
              </button>
              {showStoreDropdown && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-stone-100 overflow-hidden animate-fade-in z-50">
                  {stores.map(s => (
                    <button key={s.id} onClick={() => { onSwitchStore(s); setShowStoreDropdown(false); }} className={`w-full text-left px-5 py-4 hover:bg-stone-50 flex flex-col border-b last:border-0 ${s.id === currentStore?.id ? 'bg-stone-50' : ''}`}>
                      <span className="font-black text-sm text-[#6F4E37]">{s.name}</span>
                      <span className="text-[10px] text-stone-400 mt-1">{s.location} | {s.orderStartTime}-{s.orderCloseTime}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-3 sm:space-x-5">
          {!isAdminPath ? (
            <div className="flex items-center space-x-4">
              <Link to="/admin" className="p-3 bg-stone-100 text-stone-500 rounded-xl hover:bg-[#D4AF37] hover:text-[#6F4E37] transition-all" title="管理後台">
                <i className="fas fa-cog"></i>
              </Link>
              <button onClick={onOpenCart} className="relative p-2 text-stone-700 hover:text-[#6F4E37] transform active:scale-90 transition-all">
                <i className="fas fa-shopping-basket text-2xl"></i>
                {cartCount > 0 && <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full border-2 border-white shadow-sm">{cartCount}</span>}
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-4">
               <Link to="/" className="flex items-center space-x-2 text-stone-500 hover:text-[#6F4E37] font-black text-sm">
                 <i className="fas fa-arrow-left"></i>
                 <span>返回前台</span>
               </Link>
               {isAdmin && <button onClick={onLogout} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-xs font-black">管理登出</button>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const MenuItemCard: React.FC<{ 
  item: MenuItem; 
  isStoreOpen: boolean; 
  remaining: number | null;
  onAdd: (item: MenuItem) => void;
  highlight: boolean;
}> = ({ item, isStoreOpen, remaining, onAdd, highlight }) => {
  const isSoldOut = remaining !== null && remaining <= 0;
  const isLimited = remaining !== null;
  const isAvailable = item.isAvailable !== false;

  return (
    <div className={`group bg-white rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 border border-stone-100 flex flex-col relative ${highlight ? 'ring-4 ring-[#D4AF37] ring-offset-4' : ''} ${(!isAvailable || isSoldOut) ? 'opacity-75' : ''}`}>
      <div className="relative h-64 overflow-hidden">
        <img src={item.image} alt={item.name} className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ${(!isAvailable || isSoldOut) ? 'grayscale' : ''}`} />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          {item.tags.map(tag => (
            <span key={tag} className="bg-white/90 backdrop-blur-md text-[#6F4E37] text-[10px] font-black px-3 py-1 rounded-full shadow-sm uppercase tracking-tighter">{tag}</span>
          ))}
        </div>
        {highlight && <div className="absolute top-4 right-4 bg-[#D4AF37] text-[#6F4E37] text-[10px] font-black px-3 py-1 rounded-full shadow-lg flex items-center animate-pulse"><i className="fas fa-sparkles mr-1"></i>AI 推薦</div>}
        {(isLimited || !isAvailable) && (
          <div className={`absolute bottom-4 left-4 px-3 py-1 rounded-full text-[10px] font-black shadow-lg ${(!isAvailable || isSoldOut) ? 'bg-red-600 text-white' : 'bg-amber-100 text-amber-700 border border-amber-200'}`}>
            {!isAvailable ? '暫不供應' : isSoldOut ? '已售罄' : `剩餘 ${remaining} 份`}
          </div>
        )}
      </div>
      <div className="p-8 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-black text-stone-800 leading-tight">{item.name}</h3>
          <span className="text-[#D4AF37] font-black text-xl whitespace-nowrap ml-4">NT$ {item.price}</span>
        </div>
        <p className="text-stone-400 text-sm font-medium line-clamp-2 mb-8 flex-1">{item.description}</p>
        <button 
          disabled={!isStoreOpen || isSoldOut || !isAvailable}
          onClick={() => onAdd(item)}
          className={`w-full py-5 rounded-2xl font-black text-sm transition-all flex items-center justify-center space-x-2 shadow-lg active:scale-95 ${(!isStoreOpen || isSoldOut || !isAvailable) ? 'bg-stone-100 text-stone-300 cursor-not-allowed shadow-none' : 'bg-[#6F4E37] text-[#D4AF37] hover:bg-black'}`}
        >
          <i className={(!isAvailable || isSoldOut) ? "fas fa-times-circle" : "fas fa-cart-plus"}></i>
          <span>{!isAvailable ? '暫停預訂' : isSoldOut ? '已售完' : isStoreOpen ? '加入預訂籃' : '暫停供應'}</span>
        </button>
      </div>
    </div>
  );
};

const AdminPanel: React.FC<{ 
  menu: MenuItem[]; 
  orders: Order[];
  stores: Store[];
  authorizedStoreId: string; 
  onSaveMenu: (item: MenuItem, storeIds?: string[]) => void; 
  onDeleteMenu: (id: string) => void;
  onUpdateOrderStatus: (id: string, status: Order['status']) => void;
  onUpdateStore: (store: Store) => void;
  onAddStore: (store: Store) => void;
  onDeleteStore: (id: string) => void;
  onPrintOrder: (order: Order) => void;
}> = ({ menu, orders, stores, authorizedStoreId, onSaveMenu, onDeleteMenu, onUpdateOrderStatus, onUpdateStore, onAddStore, onDeleteStore, onPrintOrder }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'menu' | 'stores'>('dashboard');
  const [selectedAdminStore, setSelectedAdminStore] = useState<string>(authorizedStoreId);
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> & { storeIds?: string[] } | null>(null);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [isAddingStore, setIsAddingStore] = useState(false);
  
  // Menu tab filters
  const [menuSearch, setMenuSearch] = useState('');
  const [menuFilterCategory, setMenuFilterCategory] = useState('all');

  const [newStore, setNewStore] = useState<Store>({
    id: '',
    name: '',
    location: '',
    orderStartTime: '09:00',
    orderCloseTime: '17:00',
    menuItemIds: [],
    adminPassword: `admin${123 + stores.length}`
  });

  useEffect(() => {
    if (authorizedStoreId !== 'all') {
      setSelectedAdminStore(authorizedStoreId);
    }
  }, [authorizedStoreId]);

  const filteredOrders = useMemo(() => {
    return selectedAdminStore === 'all' ? orders : orders.filter(o => o.storeId === selectedAdminStore);
  }, [orders, selectedAdminStore]);

  const adminViewMenu = useMemo(() => {
    let items = menu;
    if (selectedAdminStore !== 'all') {
      const store = stores.find(s => s.id === selectedAdminStore);
      items = store ? menu.filter(m => store.menuItemIds.includes(m.id)) : [];
    }
    
    return items.filter(m => {
      const matchesSearch = m.name.toLowerCase().includes(menuSearch.toLowerCase());
      const matchesCategory = menuFilterCategory === 'all' || m.category === menuFilterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [menu, selectedAdminStore, stores, menuSearch, menuFilterCategory]);

  const stats = useMemo(() => ({
    totalRevenue: filteredOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0),
    orderCount: filteredOrders.length,
    activeItems: adminViewMenu.length,
    pendingOrders: filteredOrders.filter(o => o.status === 'pending').length
  }), [filteredOrders, adminViewMenu]);

  const viewableStores = useMemo(() => {
    return authorizedStoreId === 'all' ? stores : stores.filter(s => s.id === authorizedStoreId);
  }, [stores, authorizedStoreId]);

  const handleCreateStore = (e: React.FormEvent) => {
    e.preventDefault();
    const storeToAdd = { ...newStore, id: 's-' + Math.random().toString(36).substr(2, 5).toUpperCase() };
    onAddStore(storeToAdd);
    setIsAddingStore(false);
    setNewStore({
      id: '',
      name: '',
      location: '',
      orderStartTime: '09:00',
      orderCloseTime: '17:00',
      menuItemIds: [],
      adminPassword: `admin${123 + stores.length + 1}`
    });
  };

  const handleEditItemWithStores = (item: MenuItem) => {
    const associatedStores = stores.filter(s => s.menuItemIds.includes(item.id)).map(s => s.id);
    setEditingItem({ ...item, storeIds: associatedStores });
  };

  return (
    <div className="animate-fade-in space-y-8 pb-20 no-print">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border-b-4 border-[#D4AF37]">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-black text-[#6F4E37]">
              {authorizedStoreId === 'all' ? '系統管理中心 (總管理員)' : `${stores.find(s=>s.id===authorizedStoreId)?.name} 管理後台`}
            </h1>
            <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mt-1">Management Dashboard</p>
          </div>
          {authorizedStoreId === 'all' ? (
            <select 
              value={selectedAdminStore} 
              onChange={(e) => setSelectedAdminStore(e.target.value)}
              className="bg-stone-50 border-2 border-stone-100 rounded-xl px-4 py-2 text-sm font-black text-[#6F4E37] outline-none focus:border-[#D4AF37] transition-all"
            >
              <option value="all">🌐 全系統總覽</option>
              {stores.map(s => <option key={s.id} value={s.id}>📍 {s.name}</option>)}
            </select>
          ) : (
             <div className="px-5 py-2.5 bg-stone-50 rounded-xl border-2 border-stone-100 font-black text-[#6F4E37] text-sm flex items-center">
               <i className="fas fa-lock mr-2 text-[10px]"></i>
               <span>權限範圍已鎖定</span>
             </div>
          )}
        </div>
        <div className="flex bg-stone-100 p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
          {(['dashboard', 'orders', 'menu', 'stores'] as const).map(tab => {
            return (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`px-5 py-3 rounded-xl text-xs font-black transition-all whitespace-nowrap ${activeTab === tab ? 'bg-white text-[#6F4E37] shadow' : 'text-stone-400'}`}>
                {tab === 'dashboard' ? '數據概覽' : tab === 'orders' ? `訂單處理 (${stats.pendingOrders})` : tab === 'menu' ? '餐點管理' : '服務點設定'}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-stone-100">
            <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">區域總營收</span>
            <div className="text-3xl font-black text-[#6F4E37] mt-4">NT$ {stats.totalRevenue.toLocaleString()}</div>
          </div>
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-stone-100">
            <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">累積訂單數</span>
            <div className="text-3xl font-black text-[#D4AF37] mt-4">{stats.orderCount} 筆</div>
          </div>
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-stone-100">
            <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">待處理單量</span>
            <div className="text-3xl font-black text-amber-500 mt-4">{stats.pendingOrders} 單</div>
          </div>
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-stone-100">
            <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">品項數</span>
            <div className="text-3xl font-black text-stone-700 mt-4">{stats.activeItems} 品</div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-stone-100 animate-fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b">
                <tr>
                  <th className="px-8 py-6 font-black text-stone-400 text-[10px]">訂單編號/分機</th>
                  <th className="px-8 py-6 font-black text-stone-400 text-[10px]">來源區域</th>
                  <th className="px-8 py-6 font-black text-stone-400 text-[10px]">餐點明細與備註</th>
                  <th className="px-8 py-6 font-black text-stone-400 text-[10px]">狀態/金額</th>
                  <th className="px-8 py-6 text-right font-black text-stone-400 text-[10px]">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredOrders.length === 0 ? (
                  <tr><td colSpan={5} className="px-8 py-20 text-center text-stone-300 font-bold">目前無訂單數據</td></tr>
                ) : filteredOrders.map(o => (
                  <tr key={o.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="font-black text-[#6F4E37]">ORD-{o.id.slice(-6)}</div>
                      <div className="text-red-600 font-black text-sm">分機: {o.extension || 'N/A'}</div>
                    </td>
                    <td className="px-8 py-6 font-bold text-stone-600">{stores.find(s => s.id === o.storeId)?.name}</td>
                    <td className="px-8 py-6">
                      {o.items.map((i, idx) => (
                        <div key={idx} className="text-[11px] leading-tight mb-1">
                          <span className="font-black text-stone-700">{i.name} x{i.quantity}</span>
                          {i.note && <span className="ml-2 text-stone-400 italic">({i.note})</span>}
                        </div>
                      ))}
                    </td>
                    <td className="px-8 py-6">
                      <div className="font-black text-[#D4AF37] mb-1">NT$ {o.total}</div>
                      <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase ${o.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : o.status === 'cancelled' ? 'bg-stone-200 text-stone-500' : 'bg-amber-100 text-amber-700'}`}>
                        {o.status === 'completed' ? '已送達' : o.status === 'cancelled' ? '已取消' : '準備中'}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex justify-end space-x-2">
                        <button onClick={() => onPrintOrder(o)} className="p-2 bg-stone-100 text-stone-600 rounded-xl hover:bg-stone-200"><i className="fas fa-print"></i></button>
                        {o.status === 'pending' && <button onClick={() => onUpdateOrderStatus(o.id, 'completed')} className="text-emerald-600 font-black hover:bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100 text-[10px]">完成</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'menu' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h3 className="text-xl font-black text-[#6F4E37]">
               {selectedAdminStore === 'all' ? '全系統餐點清單' : `【${stores.find(s=>s.id===selectedAdminStore)?.name}】區域選單`}
            </h3>
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 text-xs"></i>
                <input 
                  type="text" 
                  value={menuSearch} 
                  onChange={e => setMenuSearch(e.target.value)} 
                  placeholder="搜尋餐點..." 
                  className="w-full pl-10 pr-4 py-3 bg-white rounded-xl border border-stone-200 outline-none focus:border-[#D4AF37] font-bold text-sm"
                />
              </div>
              <select 
                value={menuFilterCategory} 
                onChange={e => setMenuFilterCategory(e.target.value)}
                className="bg-white px-4 py-3 rounded-xl border border-stone-200 font-bold text-sm outline-none"
              >
                <option value="all">所有分類</option>
                {INITIAL_CATEGORIES.filter(c => c.id !== 'all').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {authorizedStoreId === 'all' && (
                <button onClick={() => setEditingItem({ id: '', name: '', description: '', price: 0, category: 'main', image: '', tags: [], maxQuantity: undefined, isAvailable: true, storeIds: [] })} className="bg-[#6F4E37] text-[#D4AF37] px-6 py-3 rounded-xl font-black shadow-md flex items-center text-sm">
                  <i className="fas fa-plus mr-2"></i>新增
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {adminViewMenu.length === 0 ? (
              <div className="col-span-full py-20 text-center text-stone-400 font-bold italic">未找到符合條件的餐點</div>
            ) : adminViewMenu.map(item => (
              <div key={item.id} className={`bg-white p-6 rounded-[2rem] shadow-sm border border-stone-100 flex items-center space-x-6 relative transition-all ${item.isAvailable === false ? 'opacity-60 grayscale' : ''}`}>
                <div className="relative">
                  <img src={item.image} className="w-20 h-20 rounded-2xl object-cover bg-stone-100 shadow-inner" alt={item.name} />
                  {item.isAvailable === false && (
                    <div className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center">
                      <i className="fas fa-eye-slash text-white text-xs"></i>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-black text-stone-800 truncate text-sm">{item.name}</h4>
                  <p className="text-[#D4AF37] font-black text-sm">NT$ {item.price}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-[9px] font-black px-2 py-0.5 bg-stone-100 text-stone-400 rounded-md uppercase">{item.category}</span>
                    {item.maxQuantity !== undefined && <span className="text-[9px] font-black px-2 py-0.5 bg-amber-50 text-amber-600 rounded-md">限量 {item.maxQuantity}</span>}
                  </div>
                </div>
                {authorizedStoreId === 'all' && (
                  <div className="flex flex-col space-y-2">
                    <button onClick={() => handleEditItemWithStores(item)} className="p-2 bg-stone-50 text-[#6F4E37] rounded-xl hover:bg-[#D4AF37] transition-colors"><i className="fas fa-edit"></i></button>
                    <button onClick={() => onDeleteMenu(item.id)} className="p-2 bg-red-50 text-red-400 rounded-xl hover:bg-red-500 hover:text-white transition-colors"><i className="fas fa-trash"></i></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'stores' && (
        <div className="space-y-6 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-black text-[#6F4E37]">{authorizedStoreId === 'all' ? '服務點管理' : '個人服務區域設定'}</h3>
            {authorizedStoreId === 'all' && (
              <button onClick={() => setIsAddingStore(true)} className="bg-[#6F4E37] text-[#D4AF37] px-8 py-4 rounded-2xl font-black shadow-lg flex items-center">
                <i className="fas fa-plus mr-2"></i>新增店家
              </button>
            )}
          </div>
          <div className="bg-white rounded-[2.5rem] shadow-xl border border-stone-100 divide-y">
            {viewableStores.map(s => (
              <div key={s.id} className="px-8 py-6 flex items-center justify-between hover:bg-stone-50 transition-all">
                <div>
                  <div className="font-black text-lg text-stone-800">{s.name}</div>
                  <div className="text-stone-400 text-xs font-bold">
                    <i className="fas fa-clock mr-2"></i>預訂時段：<span className="text-[#6F4E37]">{s.orderStartTime}</span> ~ <span className="text-red-600">{s.orderCloseTime}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => setEditingStore(s)} className="p-3 bg-stone-100 hover:bg-[#D4AF37] hover:text-[#6F4E37] transition-all rounded-xl"><i className="fas fa-cog"></i></button>
                  {authorizedStoreId === 'all' && stores.length > 1 && (
                    <button onClick={() => onDeleteStore(s.id)} className="p-3 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-all rounded-xl"><i className="fas fa-trash"></i></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- Modals --- */}
      {isAddingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsAddingStore(false)}></div>
          <div className="relative bg-white w-full max-w-lg rounded-[2.5rem] p-10 shadow-2xl animate-fade-in border-t-[12px] border-[#6F4E37]">
            <h2 className="text-2xl font-black text-[#6F4E37] mb-8">新增服務區域</h2>
            <form onSubmit={handleCreateStore} className="space-y-5">
              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">店家名稱</label>
                <input required type="text" value={newStore.name} onChange={e => setNewStore({...newStore, name: e.target.value})} placeholder="例：縣府 - 桃園分部" className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border outline-none font-black" />
              </div>
              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">地點描述</label>
                <input required type="text" value={newStore.location} onChange={e => setNewStore({...newStore, location: e.target.value})} placeholder="例：桃園市桃園區" className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border outline-none font-black" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">開始預訂</label>
                  <input type="time" value={newStore.orderStartTime} onChange={e => setNewStore({...newStore, orderStartTime: e.target.value})} className="w-full mt-1 px-4 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 font-black text-emerald-600" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">收單截止</label>
                  <input type="time" value={newStore.orderCloseTime} onChange={e => setNewStore({...newStore, orderCloseTime: e.target.value})} className="w-full mt-1 px-4 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 font-black text-red-600" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">後台登入授權碼</label>
                <input required type="text" value={newStore.adminPassword} onChange={e => setNewStore({...newStore, adminPassword: e.target.value})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-[#D4AF37] outline-none font-black text-[#6F4E37]" />
              </div>
              <div className="flex space-x-3 pt-6">
                <button type="button" onClick={() => setIsAddingStore(false)} className="flex-1 py-4 bg-stone-100 text-stone-500 rounded-2xl font-black">取消</button>
                <button type="submit" className="flex-1 py-4 bg-[#6F4E37] text-[#D4AF37] rounded-2xl font-black shadow-xl">建立店家</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditingStore(null)}></div>
           <div className="relative bg-white w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-fade-in border-t-[10px] border-[#D4AF37]">
              <h2 className="text-xl font-black text-[#6F4E37] mb-8">編輯服務點設定</h2>
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">區域名稱</label>
                  <input type="text" value={editingStore.name} onChange={e => setEditingStore({...editingStore, name: e.target.value})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">開始預訂時間</label>
                    <input type="time" value={editingStore.orderStartTime} onChange={e => setEditingStore({...editingStore, orderStartTime: e.target.value})} className="w-full mt-1 px-4 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black text-emerald-600" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest">收單截止時間</label>
                    <input type="time" value={editingStore.orderCloseTime} onChange={e => setEditingStore({...editingStore, orderCloseTime: e.target.value})} className="w-full mt-1 px-4 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-red-400 outline-none font-black text-red-600" />
                  </div>
                </div>
                <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                  <p className="text-[10px] text-amber-700 font-bold"><i className="fas fa-info-circle mr-2"></i>調整名稱或時間後，將立即反映在前台選單與預訂限制中。</p>
                </div>
                <div className="flex space-x-3 pt-6">
                  <button onClick={() => setEditingStore(null)} className="flex-1 py-4 bg-stone-100 text-stone-500 rounded-2xl font-black">取消</button>
                  <button onClick={() => { onUpdateStore(editingStore); setEditingStore(null); }} className="flex-1 py-4 bg-[#6F4E37] text-[#D4AF37] rounded-2xl font-black shadow-xl">儲存設定</button>
                </div>
              </div>
           </div>
        </div>
      )}
      
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditingItem(null)}></div>
          <div className="relative bg-white w-full max-w-4xl rounded-[2.5rem] p-10 shadow-2xl animate-fade-in border-t-[12px] border-[#D4AF37] my-8">
            <h2 className="text-2xl font-black text-[#6F4E37] mb-8 flex items-center justify-between">
              <span className="flex items-center"><i className="fas fa-pen-to-square mr-3"></i>{editingItem.id ? '編輯餐點詳情' : '新增餐點品項'}</span>
              <button onClick={() => setEditingItem({...editingItem, isAvailable: !editingItem.isAvailable})} className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-2 ${editingItem.isAvailable !== false ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                <i className={editingItem.isAvailable !== false ? "fas fa-toggle-on" : "fas fa-toggle-off"}></i>
                <span>{editingItem.isAvailable !== false ? '供應中' : '已下架'}</span>
              </button>
            </h2>
            <form className="space-y-6" onSubmit={e => { e.preventDefault(); onSaveMenu(editingItem as MenuItem, editingItem.storeIds); setEditingItem(null); }}>
              <div className="flex flex-col lg:flex-row gap-10">
                {/* Image Section */}
                <div className="w-full lg:w-48 space-y-4">
                   <div className="aspect-square w-full rounded-3xl bg-stone-100 overflow-hidden border-2 border-dashed border-stone-200 flex items-center justify-center relative group">
                      {editingItem.image ? (
                        <img src={editingItem.image} className="w-full h-full object-cover" alt="Preview" />
                      ) : (
                        <div className="text-stone-300 flex flex-col items-center">
                          <i className="fas fa-image text-3xl mb-2"></i>
                          <span className="text-[10px] font-bold">預覽圖</span>
                        </div>
                      )}
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">圖片網址</label>
                     <input value={editingItem.image} onChange={e => setEditingItem({...editingItem, image: e.target.value})} className="w-full mt-1 px-4 py-3 rounded-xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none text-xs font-bold" placeholder="https://..." required />
                   </div>
                </div>

                {/* Info Section */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="md:col-span-2">
                     <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">餐點名稱</label>
                     <input value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black text-lg" placeholder="例：特製厚切牛排餐盒" required />
                   </div>
                   
                   <div>
                     <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">價格 (NTD)</label>
                     <input type="number" value={editingItem.price} onChange={e => setEditingItem({...editingItem, price: parseInt(e.target.value)})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black text-[#D4AF37]" placeholder="0" required />
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">分類</label>
                     <select value={editingItem.category} onChange={e => setEditingItem({...editingItem, category: e.target.value as any})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black">
                       {INITIAL_CATEGORIES.filter(c => c.id !== 'all').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                     </select>
                   </div>

                   <div>
                     <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">每日限量 (不填不限)</label>
                     <input type="number" value={editingItem.maxQuantity || ''} onChange={e => setEditingItem({...editingItem, maxQuantity: e.target.value ? parseInt(e.target.value) : undefined})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black" placeholder="例：20" />
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">標籤 (以逗號隔開)</label>
                     <input value={editingItem.tags?.join(', ')} onChange={e => setEditingItem({...editingItem, tags: e.target.value.split(',').map(s => s.trim()).filter(s => s !== '')})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-black text-sm" placeholder="例：招牌, 辣味, 人氣" />
                   </div>
                </div>

                {/* Store mapping (Only for Master Admin) */}
                {authorizedStoreId === 'all' && (
                  <div className="w-full lg:w-64 bg-stone-50 p-6 rounded-3xl border border-stone-100">
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-4">開放供應的分店</label>
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                      {stores.map(s => (
                        <label key={s.id} className="flex items-center space-x-3 cursor-pointer group">
                          <input 
                            type="checkbox" 
                            checked={editingItem.storeIds?.includes(s.id)} 
                            onChange={e => {
                              const checked = e.target.checked;
                              const currentIds = editingItem.storeIds || [];
                              setEditingItem({
                                ...editingItem,
                                storeIds: checked ? [...currentIds, s.id] : currentIds.filter(id => id !== s.id)
                              });
                            }}
                            className="w-5 h-5 rounded-md border-2 border-stone-300 text-[#6F4E37] focus:ring-[#D4AF37]"
                          />
                          <span className="text-xs font-black text-stone-600 group-hover:text-[#6F4E37] transition-colors">{s.name}</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-6 pt-4 border-t border-stone-200">
                      <p className="text-[9px] text-stone-400 font-bold leading-tight">勾選後，該分店的同仁即可在前端選單中看到並訂購此餐點。</p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">餐點詳細描述</label>
                <textarea value={editingItem.description} onChange={e => setEditingItem({...editingItem, description: e.target.value})} className="w-full mt-1 px-6 py-4 rounded-2xl bg-stone-50 border-2 border-stone-100 focus:border-[#D4AF37] outline-none font-bold min-h-[120px] text-sm leading-relaxed" placeholder="請描述餐點的食材、特色、口感..." required />
              </div>

              <div className="flex space-x-4 pt-4 border-t border-stone-100">
                <button type="button" onClick={() => setEditingItem(null)} className="flex-1 py-5 bg-stone-100 text-stone-500 rounded-2xl font-black hover:bg-stone-200 transition-colors uppercase tracking-widest text-xs">取消編輯</button>
                <button type="submit" className="flex-1 py-5 bg-[#6F4E37] text-[#D4AF37] rounded-2xl font-black shadow-xl hover:bg-black transition-all flex items-center justify-center space-x-2">
                   <i className="fas fa-check-circle"></i>
                   <span className="uppercase tracking-widest text-xs">儲存變更</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [stores, setStores] = useState<Store[]>(INITIAL_STORES);
  const [currentStore, setCurrentStore] = useState<Store | null>(INITIAL_STORES[0] || null);
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [userExtension, setUserExtension] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('isAdmin') === 'true');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminStoreId, setAdminStoreId] = useState(() => sessionStorage.getItem('adminStoreId') || 'all');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiResult, setAiResult] = useState<AISuggestion | null>(null);
  const [printingOrder, setPrintingOrder] = useState<Order | null>(null);

  useEffect(() => { 
    sessionStorage.setItem('isAdmin', isAdmin.toString()); 
    sessionStorage.setItem('adminStoreId', adminStoreId);
  }, [isAdmin, adminStoreId]);

  useEffect(() => { if (printingOrder) { setTimeout(() => { window.print(); setPrintingOrder(null); }, 500); } }, [printingOrder]);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const storeMatch = stores.find(s => s.adminPassword === adminPassword);
    if (storeMatch) {
      setIsAdmin(true);
      setAdminStoreId(storeMatch.id);
      setAdminPassword('');
      return;
    }

    if (adminPassword === 'admin-master') {
      setIsAdmin(true);
      setAdminStoreId('all');
      setAdminPassword('');
      return;
    }

    alert('授權碼無效，請確認後再試！');
  };

  const getRemainingQuantity = (itemId: string): number | null => {
    const item = menu.find(m => m.id === itemId);
    if (!item || item.maxQuantity === undefined) return null;
    
    const orderedQuantity = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, order) => {
        const orderItem = order.items.find(i => i.id === itemId);
        return sum + (orderItem ? orderItem.quantity : 0);
      }, 0);
      
    const cartQuantity = cartItems
      .filter(i => i.id === itemId)
      .reduce((sum, item) => sum + item.quantity, 0);

    return Math.max(0, item.maxQuantity - orderedQuantity - cartQuantity);
  };

  const handleAddToCart = (item: MenuItem) => {
    const remaining = getRemainingQuantity(item.id);
    if (remaining !== null && remaining <= 0) {
      alert('抱歉，該餐點今日已售罄！');
      return;
    }
    setCartItems([...cartItems, { ...item, quantity: 1, note: '' }]);
  };

  const handleCheckout = () => {
    if (cartItems.length === 0 || !currentStore) return;
    if (!isWithinOrderTime(currentStore.orderStartTime, currentStore.orderCloseTime)) return;
    // 移除字數長度限制，只要有輸入即可
    if (!userExtension) {
      alert('請輸入聯繫分機');
      return;
    }

    // Double check inventory before final checkout
    for (const cartItem of cartItems) {
      const itemInMenu = menu.find(m => m.id === cartItem.id);
      if (itemInMenu && itemInMenu.maxQuantity !== undefined) {
         const orderedQuantity = orders
          .filter(o => o.status !== 'cancelled')
          .reduce((sum, order) => {
            const orderItem = order.items.find(i => i.id === cartItem.id);
            return sum + (orderItem ? orderItem.quantity : 0);
          }, 0);
         if (orderedQuantity + cartItem.quantity > itemInMenu.maxQuantity) {
           alert(`餐點「${cartItem.name}」庫存不足，無法下單！`);
           return;
         }
      }
    }

    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      storeId: currentStore.id,
      items: [...cartItems],
      total: cartItems.reduce((s, i) => s + i.price * i.quantity, 0),
      timestamp: new Date(),
      status: 'pending',
      extension: userExtension
    };
    setOrders([newOrder, ...orders]);
    setCartItems([]);
    setUserExtension('');
    setIsCartOpen(false);
    setPrintingOrder(newOrder);
  };

  const handleAISuggestion = async () => {
    if (!aiInput.trim()) return;
    setAiLoading(true);
    try {
      const result = await getMealSuggestion(aiInput, menu);
      setAiResult(result);
    } catch (error) { console.error(error); } finally { setAiLoading(false); }
  };

  const handleSaveMenu = (item: MenuItem, targetStoreIds?: string[]) => {
    const isNew = !item.id;
    const finalItem = isNew ? { ...item, id: 'm-' + Math.random().toString(36).substr(2, 5).toUpperCase() } : item;
    
    setMenu(prev => isNew ? [finalItem, ...prev] : prev.map(m => m.id === finalItem.id ? finalItem : m));
    
    if (targetStoreIds) {
      setStores(prev => prev.map(s => ({
        ...s,
        menuItemIds: targetStoreIds.includes(s.id) 
          ? Array.from(new Set([...s.menuItemIds, finalItem.id])) 
          : s.menuItemIds.filter(id => id !== finalItem.id)
      })));
    }
  };

  return (
    <Router>
      <div className="min-h-screen bg-[#FAF9F6]">
        <OrderLabel order={printingOrder} store={printingOrder ? stores.find(s => s.id === printingOrder.storeId) || null : null} />
        <Header 
          cartCount={cartItems.reduce((s, i) => s + i.quantity, 0)} onOpenCart={() => setIsCartOpen(true)}
          isAdmin={isAdmin} onLogout={() => { setIsAdmin(false); setAdminStoreId('all'); }}
          currentStore={currentStore} onSwitchStore={setCurrentStore} stores={stores}
        />

        <main className="no-print max-w-7xl mx-auto px-4 py-10">
          <Routes>
            <Route path="/" element={
              currentStore ? (
                <>
                  <div className="bg-white rounded-[2.5rem] shadow-xl p-8 mb-10 border-t-8 border-[#D4AF37]">
                     <div className="flex justify-between items-center mb-8">
                        <div><h2 className="text-3xl font-black text-[#6F4E37]">{currentStore.name}</h2><p className="text-sm text-stone-400 font-bold uppercase">{currentStore.location}</p></div>
                        <div className={`px-6 py-2.5 rounded-full font-black text-xs border-2 ${isWithinOrderTime(currentStore.orderStartTime, currentStore.orderCloseTime) ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                           {isWithinOrderTime(currentStore.orderStartTime, currentStore.orderCloseTime) ? '✅ 接受預訂中' : '❌ 非預訂時段'} | {currentStore.orderStartTime} - {currentStore.orderCloseTime}
                        </div>
                     </div>
                     <div className="flex gap-3 overflow-x-auto no-scrollbar">
                       {INITIAL_CATEGORIES.map(c => (
                         <button key={c.id} onClick={() => setActiveCategory(c.id)} className={`px-7 py-3 rounded-2xl font-black text-sm whitespace-nowrap transition-all ${activeCategory === c.id ? 'bg-[#6F4E37] text-white' : 'bg-stone-50 text-stone-400'}`}>
                            <i className={`fas ${c.icon} mr-2`}></i>{c.name}
                         </button>
                       ))}
                     </div>
                  </div>
                  <div className="mb-12 bg-[#6F4E37] rounded-[3rem] p-8 md:p-12 shadow-2xl flex flex-col md:flex-row items-center gap-10">
                    <div className="flex-1 text-center md:text-left"><h3 className="text-3xl font-black text-[#D4AF37] mb-4">縣府 AI 點餐助手</h3><p className="text-white/80 font-bold">告訴我您的心情或想吃的口味，我將為您推薦最佳餐點！</p></div>
                    <div className="w-full md:w-[450px] space-y-4">
                      <div className="relative">
                        <input type="text" value={aiInput} onChange={(e) => setAiInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAISuggestion()} placeholder="想吃點清爽的..." className="w-full bg-white/10 border-2 border-white/20 rounded-[2rem] px-8 py-5 text-white outline-none font-bold" />
                        <button onClick={handleAISuggestion} className="absolute right-3 top-3 bottom-3 bg-[#D4AF37] text-[#6F4E37] px-6 rounded-2xl font-black">{aiLoading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-magic"></i>}</button>
                      </div>
                      {aiResult && <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/10 text-white font-bold text-sm animate-fade-in">{aiResult.recommendation}</div>}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
                    {menu.filter(item => currentStore.menuItemIds.includes(item.id) && (activeCategory === 'all' || item.category === activeCategory)).map(item => (
                      <MenuItemCard key={item.id} item={item} isStoreOpen={isWithinOrderTime(currentStore.orderStartTime, currentStore.orderCloseTime)} remaining={getRemainingQuantity(item.id)} onAdd={handleAddToCart} highlight={aiResult?.suggestedItemIds.includes(item.id) || false} />
                    ))}
                  </div>
                </>
              ) : null
            } />
            <Route path="/admin" element={
              isAdmin ? (
                <AdminPanel 
                  menu={menu} orders={orders} stores={stores}
                  authorizedStoreId={adminStoreId}
                  onSaveMenu={handleSaveMenu} 
                  onDeleteMenu={id => {
                    if (window.confirm('確定要刪除此餐點嗎？這將會從全系統中移除。')) {
                      setMenu(menu.filter(i => i.id !== id));
                      setStores(stores.map(s => ({ ...s, menuItemIds: s.menuItemIds.filter(mid => mid !== id) })));
                    }
                  }}
                  onUpdateOrderStatus={(id, s) => setOrders(orders.map(o => o.id === id ? {...o, status: s} : o))} 
                  onUpdateStore={s => setStores(stores.map(x => x.id === s.id ? s : x))}
                  onAddStore={s => setStores([...stores, s])}
                  onDeleteStore={id => {
                    if (window.confirm('確定要移除此服務點嗎？')) {
                      const filtered = stores.filter(s => s.id !== id);
                      setStores(filtered);
                      if (currentStore?.id === id) setCurrentStore(filtered[0] || null);
                    }
                  }}
                  onPrintOrder={setPrintingOrder}
                />
              ) : (
                <div className="flex justify-center py-20">
                  <div className="bg-white p-12 rounded-[3rem] shadow-2xl text-center max-w-sm border-t-8 border-[#D4AF37]">
                    <div className="w-20 h-20 bg-stone-50 text-[#6F4E37] rounded-3xl flex items-center justify-center mx-auto mb-6"><i className="fas fa-user-shield text-3xl"></i></div>
                    <h2 className="text-2xl font-black text-[#6F4E37] mb-8">管理權限校驗</h2>
                    <form onSubmit={handleAdminLogin} className="space-y-4">
                      <input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="請輸入授權碼" className="w-full px-6 py-4 rounded-2xl bg-stone-50 border-2 border-transparent focus:border-[#D4AF37] outline-none font-black text-center" />
                      <button type="submit" className="w-full bg-[#6F4E37] text-[#D4AF37] px-10 py-5 rounded-[2rem] font-black text-lg shadow-xl hover:bg-black transition-all">授權登入</button>
                    </form>
                    <p className="mt-6 text-[10px] text-stone-400 font-bold uppercase tracking-widest">Supports individual store keys</p>
                  </div>
                </div>
              )
            } />
          </Routes>
        </main>

        <div className={`no-print fixed inset-0 z-50 flex justify-end transition-all ${isCartOpen ? 'visible' : 'invisible'}`}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}></div>
          <div className={`relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col p-8 transition-transform border-l-8 border-[#D4AF37] ${isCartOpen ? 'translate-x-0' : 'translate-x-full'}`}>
             <h2 className="text-3xl font-black text-[#6F4E37] mb-8">預訂籃</h2>
             <div className="flex-1 space-y-6 overflow-y-auto no-scrollbar">
               {cartItems.map((i, idx) => (
                 <div key={idx} className="flex flex-col border-b border-stone-100 pb-4">
                   <div className="flex justify-between items-center">
                    <div className="font-black text-stone-700">{i.name}</div>
                    <button onClick={() => setCartItems(cartItems.filter((_, index) => index !== idx))} className="text-red-400 text-xs font-black">移除</button>
                   </div>
                   <input type="text" placeholder="備註 (例: 去冰、不蔥...)" value={i.note} onChange={(e) => setCartItems(cartItems.map((item, index) => index === idx ? {...item, note: e.target.value} : item))} className="mt-2 text-[11px] font-bold border-b border-stone-100 focus:border-[#D4AF37] outline-none py-1 text-[#6F4E37]" />
                 </div>
               ))}
             </div>
             {cartItems.length > 0 && (
              <div className="mt-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1">聯繫分機 (必填)</label>
                <input 
                  type="text" 
                  value={userExtension} 
                  onChange={(e) => setUserExtension(e.target.value.replace(/\D/g, ''))} 
                  placeholder="輸入聯繫分機" 
                  className="w-full mt-1 px-4 py-3 rounded-xl bg-white border outline-none font-black text-[#6F4E37]" 
                />
              </div>
             )}
             <div className="pt-6 border-t mt-4">
                <div className="flex justify-between text-2xl text-[#6F4E37] font-black mb-4"><span>總計</span><span>NT$ {cartItems.reduce((s, i) => s + i.price * i.quantity, 0)}</span></div>
                <button onClick={handleCheckout} disabled={cartItems.length === 0 || !userExtension} className="w-full py-5 bg-[#6F4E37] text-[#D4AF37] rounded-3xl text-xl font-black shadow-xl disabled:opacity-30">確認下單</button>
             </div>
          </div>
        </div>

        <style>{`
          .no-scrollbar::-webkit-scrollbar { display: none; }
          .animate-fade-in { animation: fadeIn 0.4s ease-out; }
          @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          @media print { .no-print { display: none !important; } .print-only { display: block !important; } body { background: white; } }
        `}</style>
      </div>
    </Router>
  );
};

export default App;
