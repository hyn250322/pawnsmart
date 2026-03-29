import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Ticket, Users, FileBarChart, LogOut, Menu, ArrowRightLeft, Wallet, Settings as SettingsIcon, ShoppingBag, Loader2, AlertCircle, X } from 'lucide-react';
import Dashboard from './components/Dashboard';
import TicketManager from './components/TicketManager';
import Reports from './components/Reports';
import CustomerManager from './components/CustomerManager';
import TransactionManager from './components/TransactionManager';
import ExpenseManager from './components/ExpenseManager';
import Settings from './components/Settings';
import LiquidationManager from './components/LiquidationManager';
import Auth from './components/Auth';
import { Customer, PawnTicket, Transaction, Expense, ShopSettings, TransactionType, ExpenseStatus, User } from './types';
import { DataService } from './services/dataService';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pawn_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'tickets' | 'transactions' | 'customers' | 'reports' | 'expenses' | 'settings' | 'liquidation'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const [settings, setSettings] = useState<ShopSettings>(() => {
    const saved = localStorage.getItem('pawn_settings');
    return saved ? JSON.parse(saved) : { 
      shopName: 'PawnSmart', address: '', phone: '', taxId: '', logoUrl: '', darkMode: false 
    };
  });

  const [tickets, setTickets] = useState<PawnTicket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pawn_user', JSON.stringify(currentUser));
      loadData(currentUser.id);
      if (!settings.shopName || settings.shopName === 'PawnSmart') {
        setSettings(prev => ({ ...prev, shopName: currentUser.shopName }));
      }
    } else {
      localStorage.removeItem('pawn_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('pawn_settings', JSON.stringify(settings));
  }, [settings]);

  const loadData = async (userId: string) => {
    setIsLoading(true);
    try {
      const dbData = await DataService.fetchAllData(userId);
      if (dbData && dbData.success) {
        setTickets(Array.isArray(dbData.tickets) ? dbData.tickets : []);
        setCustomers(Array.isArray(dbData.customers) ? dbData.customers : []);
        setTransactions(Array.isArray(dbData.transactions) ? dbData.transactions : []);
        setExpenses(Array.isArray(dbData.expenses) ? dbData.expenses : []);
      }
    } catch (error) {
      console.error("Lỗi tải dữ liệu:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const performLogout = (e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    setCurrentUser(null);
    setTickets([]);
    setCustomers([]);
    setTransactions([]);
    setExpenses([]);
    setActiveTab('dashboard');
    localStorage.removeItem('pawn_user');
    setShowLogoutModal(false);
  };

  const handleOpenLogoutModal = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowLogoutModal(true);
  };

  if (!currentUser) {
    return <Auth onLogin={setCurrentUser} />;
  }

  // ✅ FIX: Nhận thêm tham số afterSave callback
  // afterSave chỉ được gọi SAU KHI ticket đã INSERT thành công vào DB
  // Điều này đảm bảo FK_Transaction_Ticket không bao giờ bị vi phạm
  const handleAddTicket = async (newTicket: PawnTicket, afterSave?: (ticketId: string) => void) => {
    // ✅ FIX: Đảm bảo customerId rỗng được chuyển thành null/undefined
    // để SQL Server nhận NULL thay vì chuỗi rỗng vi phạm FK_Ticket_Customer
    const ticketToSave: PawnTicket = {
      ...newTicket,
      customerId: newTicket.customerId || (undefined as any)
    };

    const success = await DataService.saveTicket(ticketToSave, currentUser.id);
    if (success) {
      setTickets(prev => [ticketToSave, ...prev]);
      // Gọi callback sau khi ticket đã lưu xong → Transaction INSERT sau Ticket
      afterSave?.(ticketToSave.id);
    }
  };

  const handleUpdateTicket = async (updatedTicket: PawnTicket) => {
    const success = await DataService.saveTicket(updatedTicket, currentUser.id);
    if (success) setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
  };

  const handleDeleteTicket = async (id: string) => {
    const success = await DataService.deleteTicket(id, currentUser.id);
    if (success) setTickets(prev => prev.filter(t => t.id !== id));
  };

  const handleAddCustomer = async (newCustomer: Customer) => {
    const success = await DataService.saveCustomer(newCustomer, currentUser.id);
    if (success) setCustomers(prev => [newCustomer, ...prev]);
  };

  const handleUpdateCustomer = async (customer: Customer) => {
    const success = await DataService.saveCustomer(customer, currentUser.id);
    if (success) setCustomers(prev => prev.map(c => c.id === customer.id ? customer : c));
  };

  const handleDeleteCustomer = async (id: string) => {
    const success = await DataService.deleteCustomer(id, currentUser.id);
    if (success) setCustomers(prev => prev.filter(c => c.id !== id));
  };

  const handleAddTransaction = async (newTransaction: Transaction) => {
    if (!currentUser) return;
    const success = await DataService.saveTransaction(newTransaction, currentUser.id);
    if (success) setTransactions(prev => [newTransaction, ...prev]);
  };

  const handleAddExpense = async (newExpense: Expense) => {
    const success = await DataService.saveExpense(newExpense, currentUser.id);
    if (success) {
      setExpenses(prev => [newExpense, ...prev]);
      const tx: Transaction = {
        id: `TR_EXP_${newExpense.id}`,
        type: TransactionType.EXPENSE,
        amount: newExpense.amount,
        date: newExpense.date,
        description: `Phát sinh: ${newExpense.reason}`
      };
      handleAddTransaction(tx);
    }
  };

  const handleUpdateExpense = async (updatedExpense: Expense) => {
    const success = await DataService.saveExpense(updatedExpense, currentUser.id);
    if (success) {
      setExpenses(prev => prev.map(e => e.id === updatedExpense.id ? updatedExpense : e));
      if (updatedExpense.status === ExpenseStatus.REPAID) {
        const tx: Transaction = {
          id: `TR_REPAY_${Date.now()}`,
          type: TransactionType.REPAYMENT,
          amount: updatedExpense.amount,
          date: updatedExpense.repaymentDate || new Date().toISOString(),
          description: `Hoàn tiền mượn: ${updatedExpense.reason}`
        };
        handleAddTransaction(tx);
      }
    }
  };

  const handleDeleteExpense = async (id: string) => {
    const success = await DataService.deleteExpense(id, currentUser.id);
    if (success) setExpenses(prev => prev.filter(e => e.id !== id));
  };

  const NavItem = ({ id, label, icon: Icon }: { id: string, label: string, icon: any }) => (
    <button
      onClick={() => setActiveTab(id as any)}
      className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-bold text-sm ${
        activeTab === id 
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <Icon className="w-5 h-5" />
      {isSidebarOpen && label}
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <aside className={`${isSidebarOpen ? 'w-72' : 'w-24'} bg-white border-r border-slate-100 transition-all duration-300 flex flex-col z-30 p-6 hidden md:flex`}>
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-200 shrink-0">
             {settings.shopName.charAt(0).toUpperCase()}
          </div>
          {isSidebarOpen && <h1 className="text-slate-800 font-bold text-xl truncate tracking-tight">{settings.shopName}</h1>}
        </div>
        
        <nav className="flex-1 space-y-2">
          <NavItem id="dashboard" label="Tổng Quan" icon={LayoutDashboard} />
          <NavItem id="tickets" label="Phiếu Cầm" icon={Ticket} />
          <NavItem id="liquidation" label="Kho Thanh Lý" icon={ShoppingBag} />
          <NavItem id="transactions" label="Giao Dịch" icon={ArrowRightLeft} />
          <NavItem id="expenses" label="Phát Sinh" icon={Wallet} />
          <NavItem id="customers" label="Khách Hàng" icon={Users} />
          <NavItem id="reports" label="Báo Cáo" icon={FileBarChart} />
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-50">
           <NavItem id="settings" label="Cài Đặt" icon={SettingsIcon} />
           <button 
             type="button"
             onClick={handleOpenLogoutModal} 
             className="w-full flex items-center gap-4 px-5 py-4 text-slate-400 hover:text-rose-500 transition-colors font-bold text-sm mt-2 cursor-pointer outline-none active:bg-rose-50 rounded-xl"
           >
             <LogOut className="w-5 h-5" />
             {isSidebarOpen && "Đăng Xuất"}
           </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-10 sticky top-0 z-20">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 cursor-pointer">
             <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{currentUser.shopName}</p>
              <p className="text-sm font-bold text-slate-800">Cửa hàng của tôi</p>
            </div>
            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-bold border-2 border-white shadow-sm">
                {currentUser.shopName.substring(0,2).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-10 bg-slate-50/50">
           <div className="max-w-7xl mx-auto">
              {isLoading ? (
                <div className="h-64 flex flex-col items-center justify-center">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
                  <p className="text-slate-500 font-bold italic">Đang tải không gian làm việc của bạn...</p>
                </div>
              ) : (
                <>
                  {activeTab === 'dashboard' && <Dashboard transactions={transactions} tickets={tickets} expenses={expenses} onAddTransaction={handleAddTransaction} />}
                  {activeTab === 'tickets' && <TicketManager tickets={tickets} customers={customers} transactions={transactions} onAddTicket={handleAddTicket} onUpdateTicket={handleUpdateTicket} onDeleteTicket={handleDeleteTicket} onAddTransaction={handleAddTransaction} onAddCustomer={handleAddCustomer} />}
                  {activeTab === 'liquidation' && <LiquidationManager tickets={tickets} customers={customers} onUpdateTicket={handleUpdateTicket} onAddTransaction={handleAddTransaction} onAddTicket={handleAddTicket} />}
                  {activeTab === 'transactions' && <TransactionManager tickets={tickets} transactions={transactions} customers={customers} onAddTransaction={handleAddTransaction} onUpdateTicket={handleUpdateTicket} />}
                  {activeTab === 'expenses' && <ExpenseManager expenses={expenses} onAddExpense={handleAddExpense} onUpdateExpense={handleUpdateExpense} onDeleteExpense={handleDeleteExpense} />}
                  {activeTab === 'reports' && <Reports transactions={transactions} />}
                  {activeTab === 'customers' && <CustomerManager customers={customers} tickets={tickets} onAddCustomer={handleAddCustomer} onUpdateCustomer={handleUpdateCustomer} onDeleteCustomer={handleDeleteCustomer} />}
                  {activeTab === 'settings' && <Settings settings={settings} onUpdateSettings={setSettings} userId={currentUser.id} />}
                </>
              )}
           </div>
        </div>
      </main>

      {showLogoutModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6 z-[9999] animate-fadeIn">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm p-8 text-center relative overflow-hidden border border-slate-100">
            <button 
              onClick={() => setShowLogoutModal(false)}
              className="absolute top-6 right-6 p-2 text-slate-300 hover:text-slate-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center text-rose-500 mx-auto mb-6 shadow-lg shadow-rose-100 transition-transform hover:scale-110">
              <LogOut className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Xác nhận Đăng xuất</h3>
            <p className="text-slate-500 text-sm font-medium mb-8 leading-relaxed">
              Bạn có chắc chắn muốn rời khỏi hệ thống và kết thúc phiên làm việc này không?
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setShowLogoutModal(false)}
                className="py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={(e) => performLogout(e)}
                className="py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-rose-200 transition-all active:scale-95"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;