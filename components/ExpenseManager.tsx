import React, { useState } from 'react';
import { Expense, ExpenseStatus, ExpenseType } from '../types';
import { Plus, Wallet, Zap, Coffee, CheckCircle2, RotateCcw, Trash2, Filter, Search, AlertTriangle } from 'lucide-react';
import MoneyInput from './MoneyInput';

interface ExpenseManagerProps {
  expenses: Expense[];
  onAddExpense: (expense: Expense) => void;
  onUpdateExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

const ExpenseManager: React.FC<ExpenseManagerProps> = ({ expenses = [], onAddExpense, onUpdateExpense, onDeleteExpense }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [expenseToRepay, setExpenseToRepay] = useState<Expense | null>(null);
  const [filterType, setFilterType] = useState<ExpenseType | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [reason, setReason] = useState('');
  const [isBorrowing, setIsBorrowing] = useState(false);

  // ✅ FIX: Guard prop undefined
  const safeExpenses = Array.isArray(expenses) ? expenses : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !reason) return;
    onAddExpense({
      id: `EX${Date.now()}`,
      amount,
      reason,
      date: new Date().toISOString(),
      type: isBorrowing ? ExpenseType.PERSONAL : ExpenseType.OPERATING,
      status: isBorrowing ? ExpenseStatus.PENDING : ExpenseStatus.COMPLETED
    });
    setShowAddModal(false);
    resetForm();
  };

  const confirmRepay = () => {
    if (expenseToRepay) {
      onUpdateExpense({ ...expenseToRepay, status: ExpenseStatus.REPAID, repaymentDate: new Date().toISOString() });
      setExpenseToRepay(null);
    }
  };

  const confirmDelete = () => {
    if (expenseToDelete) {
      onDeleteExpense(expenseToDelete.id);
      setExpenseToDelete(null);
    }
  };

  const resetForm = () => { setAmount(0); setReason(''); setIsBorrowing(false); };

  // ✅ FIX: Guard e.reason, e.date, e.amount trước khi gọi string/number methods
  const filteredExpenses = safeExpenses.filter(e => {
    const matchesType = filterType === 'ALL' || e.type === filterType;
    const matchesSearch = (e.reason ?? '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  }).sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime());

  const totalPending = safeExpenses
    .filter(e => e.status === ExpenseStatus.PENDING)
    .reduce((sum, e) => sum + (e.amount ?? 0), 0);

  const totalOperating = safeExpenses
    .filter(e => e.type === ExpenseType.OPERATING)
    .reduce((sum, e) => sum + (e.amount ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Quản lý Phát sinh nội bộ</h2>
          <p className="text-sm text-slate-500 mt-1">Ghi nhận chi phí vận hành tiệm và các khoản mượn cá nhân</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm shadow-rose-200"
        >
          <Plus className="w-5 h-5" />
          Tạo phát sinh mới
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-orange-100 text-orange-600 rounded-full"><Coffee className="w-6 h-6" /></div>
          <div>
            <p className="text-sm text-slate-500">Đang cho mượn (Chưa trả)</p>
            <p className="text-2xl font-bold text-orange-700">{totalPending.toLocaleString('vi-VN')} <span className="text-xs font-normal text-slate-500">VND</span></p>
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-slate-200 text-slate-600 rounded-full"><Zap className="w-6 h-6" /></div>
          <div>
            <p className="text-sm text-slate-500">Tổng chi vận hành (Toàn thời gian)</p>
            <p className="text-2xl font-bold text-slate-700">{totalOperating.toLocaleString('vi-VN')} <span className="text-xs font-normal text-slate-500">VND</span></p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm lý do phát sinh..."
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            className="border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-rose-500 outline-none text-sm"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as ExpenseType | 'ALL')}
          >
            <option value="ALL">Tất cả loại</option>
            <option value={ExpenseType.OPERATING}>Chỉ Vận hành</option>
            <option value={ExpenseType.PERSONAL}>Chỉ Cá nhân/Mượn</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase font-medium">
            <tr>
              <th className="p-4">Thời gian</th>
              <th className="p-4">Lý do</th>
              <th className="p-4">Loại</th>
              <th className="p-4 text-right">Số tiền</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredExpenses.map((expense, idx) =>(
              <tr key={expense.id ?? `exp-${idx}`} className="hover:bg-slate-50">
                <td className="p-4 text-slate-600">
                  {/* ✅ FIX: Guard date */}
                  {expense.date ? new Date(expense.date).toLocaleDateString('vi-VN') : '—'}
                  <div className="text-xs text-slate-400">
                    {expense.date ? new Date(expense.date).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) : ''}
                  </div>
                </td>
                <td className="p-4 font-medium text-slate-800">{expense.reason}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold border ${expense.type === ExpenseType.OPERATING ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-orange-50 text-orange-600 border-orange-100'}`}>
                    {expense.type === ExpenseType.OPERATING ? 'Vận hành' : 'Mượn/Cá nhân'}
                  </span>
                </td>
                {/* ✅ FIX: Guard amount */}
                <td className="p-4 text-right font-mono font-bold text-rose-600">
                  -{(expense.amount ?? 0).toLocaleString('vi-VN')}
                </td>
                <td className="p-4 text-center">
                  {expense.status === ExpenseStatus.COMPLETED && (
                    <span className="text-xs text-slate-400 font-medium bg-slate-100 px-2 py-1 rounded-full">Đã chi</span>
                  )}
                  {expense.status === ExpenseStatus.PENDING && (
                    <span className="text-xs text-orange-600 font-bold bg-orange-100 px-2 py-1 rounded-full animate-pulse">Đang mượn</span>
                  )}
                  {expense.status === ExpenseStatus.REPAID && (
                    <div className="flex flex-col items-center">
                      <span className="text-xs text-emerald-600 font-bold bg-emerald-100 px-2 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Đã trả
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1">
                        {expense.repaymentDate ? new Date(expense.repaymentDate).toLocaleDateString('vi-VN') : ''}
                      </span>
                    </div>
                  )}
                </td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    {expense.status === ExpenseStatus.PENDING && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setExpenseToRepay(expense); }}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" /> Hoàn trả
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setExpenseToDelete(expense); }}
                      className="text-slate-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredExpenses.length === 0 && (
              <tr>
                <td colSpan={6} className="p-12 text-center text-slate-400">Chưa có dữ liệu phát sinh.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-fadeIn">
            <h3 className="text-xl font-bold text-slate-800 mb-4">Ghi nhận phát sinh mới</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <MoneyInput label="Số tiền (VND)" value={amount} onChange={setAmount} required />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Lý do/Ghi chú</label>
                <input
                  type="text" required
                  placeholder="Ví dụ: Tiền điện, Ăn sáng, Ứng lương..."
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-rose-500"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2 py-2">
                <input
                  type="checkbox" id="isBorrowing"
                  className="w-4 h-4 text-rose-600 border-slate-300 rounded cursor-pointer"
                  checked={isBorrowing}
                  onChange={(e) => setIsBorrowing(e.target.checked)}
                />
                <label htmlFor="isBorrowing" className="text-sm text-slate-700 font-medium cursor-pointer select-none">
                  Đây là khoản ứng/mượn (Cần hoàn trả)
                </label>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy bỏ</button>
                <button type="submit" className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold shadow-lg shadow-rose-200">Xác nhận</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Repay Modal */}
      {expenseToRepay && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 animate-fadeIn">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                <RotateCcw className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Xác nhận hoàn tiền?</h3>
              <p className="text-slate-500 text-sm mb-6">
                Bạn đã nhận lại <span className="font-bold text-emerald-600">{(expenseToRepay.amount ?? 0).toLocaleString('vi-VN')} VND</span> từ "{expenseToRepay.reason}"?
              </p>
              <div className="flex gap-3 w-full">
                <button onClick={() => setExpenseToRepay(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy</button>
                <button onClick={confirmRepay} className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">Đã thu tiền</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {expenseToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 animate-fadeIn">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Xóa khoản phát sinh?</h3>
              <p className="text-slate-500 text-sm mb-6">
                Bạn có chắc chắn muốn xóa: <span className="font-bold">{expenseToDelete.reason}</span>?
              </p>
              <div className="flex gap-3 w-full">
                <button onClick={() => setExpenseToDelete(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy</button>
                <button onClick={confirmDelete} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium">Xóa</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseManager;