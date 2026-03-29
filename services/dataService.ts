import { PawnTicket, Customer, Transaction, Expense, User } from '../types';

const getIpc = () => {
  if (typeof window !== 'undefined' && (window as any).electronAPI) {
    return (window as any).electronAPI;
  }
  return null;
};

const ipc = getIpc();

const WEB_STORAGE_KEYS = {
  USERS: 'pawn_web_users',
  DATA_PREFIX: 'pawn_data_'
};

/**
 * Hàm hỗ trợ lấy dữ liệu an toàn cho Web Mode
 */
const getWebData = (userId: string) => {
  const raw = localStorage.getItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId);
  const data = raw ? JSON.parse(raw) : {};
  return {
    tickets: data.tickets || [],
    customers: data.customers || [],
    transactions: data.transactions || [],
    expenses: data.expenses || []
  };
};

export const DataService = {
  login: async (email: string, password: string, serverName?: string, dbUsername?: string, dbPassword?: string) => {
    if (ipc) {
      return await ipc.invoke('auth-login', { 
        email, 
        password, 
        serverName: serverName || 'DESKTOP-FDQG76L\\SQLEXPRESS',
        dbUsername: dbUsername || '',
        dbPassword: dbPassword || ''
      });
    }
    
    // Fallback cho web mode
    const users = JSON.parse(localStorage.getItem(WEB_STORAGE_KEYS.USERS) || '[]');
    const user = users.find((u: any) => u.email === email && u.password === password);
    if (user) {
      const { password, ...userWithoutPass } = user;
      return { success: true, user: userWithoutPass };
    }
    return { success: false, error: 'Sai email hoặc mật khẩu (Demo Web)' };
  },

  register: async (email: string, password: string, shopName: string, serverName?: string, dbUsername?: string, dbPassword?: string) => {
    if (ipc) {
      return await ipc.invoke('auth-register', { 
        email, 
        password, 
        shopName, 
        serverName: serverName || 'DESKTOP-FDQG76L\\SQLEXPRESS',
        dbUsername: dbUsername || '',
        dbPassword: dbPassword || ''
      });
    }

    // Fallback cho web mode
    const users = JSON.parse(localStorage.getItem(WEB_STORAGE_KEYS.USERS) || '[]');
    if (users.some((u: any) => u.email === email)) return { success: false, error: 'Email đã tồn tại' };
    
    const newUser = { id: `U${Date.now()}`, email, shopName, password };
    localStorage.setItem(WEB_STORAGE_KEYS.USERS, JSON.stringify([...users, newUser]));
    const { password: p, ...userWithoutPass } = newUser;
    return { success: true, user: userWithoutPass };
  },

  fetchAllData: async (userId: string) => {
    if (ipc) return await ipc.invoke('db-get-all', userId);
    return { ...getWebData(userId), success: true };
  },

  saveTicket: async (ticket: PawnTicket, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-save-ticket', { ticket, userId });
      return res.success;
    }
    const data = getWebData(userId);
    const idx = data.tickets.findIndex((t: any) => t.id === ticket.id);
    if (idx > -1) data.tickets[idx] = ticket; else data.tickets.unshift(ticket);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  saveCustomer: async (customer: Customer, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-save-customer', { customer, userId });
      return res.success;
    }
    const data = getWebData(userId);
    const idx = data.customers.findIndex((c: any) => c.id === customer.id);
    if (idx > -1) data.customers[idx] = customer; else data.customers.unshift(customer);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  saveTransaction: async (transaction: Transaction, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-save-transaction', { transaction, userId });
      return res.success;
    }
    const data = getWebData(userId);
    data.transactions.unshift(transaction);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  saveExpense: async (expense: Expense, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-save-expense', { expense, userId });
      return res.success;
    }
    const data = getWebData(userId);
    const idx = data.expenses.findIndex((e: any) => e.id === expense.id);
    if (idx > -1) data.expenses[idx] = expense; else data.expenses.unshift(expense);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  deleteTicket: async (id: string, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-delete-ticket', { id, userId });
      return res.success;
    }
    const data = getWebData(userId);
    data.tickets = data.tickets.filter((t: any) => t.id !== id);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  deleteCustomer: async (id: string, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-delete-customer', { id, userId });
      return res.success;
    }
    const data = getWebData(userId);
    data.customers = data.customers.filter((c: any) => c.id !== id);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  deleteExpense: async (id: string, userId: string) => {
    if (ipc) {
      const res = await ipc.invoke('db-delete-expense', { id, userId });
      return res.success;
    }
    const data = getWebData(userId);
    data.expenses = data.expenses.filter((e: any) => e.id !== id);
    localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
    return true;
  },

  exportData: async (userId: string) => {
    const data = await DataService.fetchAllData(userId);
    if (data && data.success) {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pawnsmart_backup_${userId}.json`;
      a.click();
    }
  },

  importData: async (content: string, userId: string) => {
    try {
      const data = JSON.parse(content);
      localStorage.setItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId, JSON.stringify(data));
      return true;
    } catch (e) { return false; }
  },

  clearAll: async (userId: string) => {
    if (ipc) await ipc.invoke('db-clear-all', userId);
    localStorage.removeItem(WEB_STORAGE_KEYS.DATA_PREFIX + userId);
  }
};