import React, { useState } from 'react';
import { PawnTicket, Transaction, TransactionType, TicketStatus, Customer } from '../types';
import { Search, ArrowUpRight, ArrowDownLeft, Banknote, Calendar, CreditCard, ChevronRight, CheckCircle2, History, Plus } from 'lucide-react';
import MoneyInput from './MoneyInput';

interface TransactionManagerProps {
  tickets: PawnTicket[];
  transactions: Transaction[];
  customers: Customer[];
  onAddTransaction: (transaction: Transaction) => void;
  onUpdateTicket: (ticket: PawnTicket) => void;
}

type ActionType = 'REDEEM' | 'TOPUP' | 'INTEREST' | 'PAY_PRINCIPAL';

const TransactionManager: React.FC<TransactionManagerProps> = ({ 
  tickets, 
  transactions, 
  customers,
  onAddTransaction, 
  onUpdateTicket 
}) => {
  const [showModal, setShowModal] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [actionType, setActionType] = useState<ActionType>('REDEEM');
  const [amount, setAmount] = useState<number>(0);
  const [interestAmount, setInterestAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [customTransactionDate, setCustomTransactionDate] = useState('');
  const [ticketSearch, setTicketSearch] = useState('');

  const activeTickets = tickets.filter(t => t.status === TicketStatus.ACTIVE);
  
  // ✅ FIX: Guard t.date trước khi truyền vào Date constructor
  const sortedTransactions = [...transactions].sort((a, b) => 
    new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime()
  );

  const selectedTicket = tickets.find(t => t.id === selectedTicketId);
  const selectedCustomer = selectedTicket ? customers.find(c => c.id === selectedTicket.customerId) : null;

  const handleOpenModal = () => {
    setShowModal(true);
    setAmount(0);
    setInterestAmount(0);
    setDescription('');
    setSelectedTicketId('');
    setActionType('REDEEM');
    const d = new Date();
    setCustomTransactionDate(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
  };

  const handleSelectTicket = (id: string) => {
    setSelectedTicketId(id);
    const ticket = tickets.find(t => t.id === id);
    if (ticket) {
      if (actionType === 'REDEEM') {
        setAmount(ticket.loanAmount ?? 0);
        setInterestAmount(0);
      } else {
        setAmount(0);
        setInterestAmount(0);
      }
      setDescription('');
    }
  };

  const handleActionTypeChange = (type: ActionType) => {
    setActionType(type);
    if (selectedTicket) {
      if (type === 'REDEEM') {
        setAmount(selectedTicket.loanAmount ?? 0);
        setInterestAmount(0);
      } else {
        setAmount(0);
        setInterestAmount(0);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    const now = new Date();
    const [y, m, d] = customTransactionDate.split('-').map(Number);
    const finalDateIso = new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds()).toISOString();

    if (actionType === 'REDEEM') {
      onAddTransaction({
        id: `TR${Date.now()}_P`,
        ticketId: selectedTicket.id,
        type: TransactionType.PRINCIPAL_IN,
        amount,
        date: finalDateIso,
        description: description || `Thu gốc - Tất toán phiếu ${selectedTicket.id}`
      });

      if (interestAmount > 0) {
        onAddTransaction({
          id: `TR${Date.now()}_I`,
          ticketId: selectedTicket.id,
          type: TransactionType.INTEREST_IN,
          amount: interestAmount,
          date: finalDateIso,
          description: description ? `${description} (Phần lãi)` : `Thu lãi - Tất toán phiếu ${selectedTicket.id}`
        });
      }

      onUpdateTicket({ ...selectedTicket, status: TicketStatus.REDEEMED, endDate: finalDateIso });
    } else {
      let transactionType = TransactionType.PRINCIPAL_IN;
      let descPrefix = '';

      if (actionType === 'TOPUP') {
        transactionType = TransactionType.ADDITIONAL_LOAN;
        descPrefix = 'Thế thêm';
        onUpdateTicket({ ...selectedTicket, loanAmount: (selectedTicket.loanAmount ?? 0) + amount });
      } else if (actionType === 'INTEREST') {
        transactionType = TransactionType.INTEREST_IN;
        descPrefix = 'Thu lãi';
      } else if (actionType === 'PAY_PRINCIPAL') {
        transactionType = TransactionType.PARTIAL_PAYMENT;
        descPrefix = 'Trả bớt gốc';
        onUpdateTicket({ ...selectedTicket, loanAmount: (selectedTicket.loanAmount ?? 0) - amount });
      }

      onAddTransaction({
        id: `TR${Date.now()}`,
        ticketId: selectedTicket.id,
        type: transactionType,
        amount,
        date: finalDateIso,
        description: description || `${descPrefix} phiếu ${selectedTicket.id}`
      });
    }

    setShowModal(false);
  };

  // ✅ FIX: Guard tất cả string methods trên data từ DB
  const filteredActiveTickets = activeTickets.filter(t => {
    const c = customers.find(cust => cust.id === t.customerId);
    const searchLower = ticketSearch.toLowerCase();
    return (
      (t.id ?? '').toLowerCase().includes(searchLower) ||
      (t.assetName ?? '').toLowerCase().includes(searchLower) ||
      (c && (c.name ?? '').toLowerCase().includes(searchLower))
    );
  });

  const totalPayment = actionType === 'REDEEM' ? amount + interestAmount : amount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Giao dịch & Dòng tiền</h2>
        <button 
          onClick={handleOpenModal}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 transition-colors shadow-sm shadow-emerald-200"
        >
          <CreditCard className="w-5 h-5" />
          Tạo giao dịch mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[600px]">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
            <h3 className="font-semibold text-slate-700 flex items-center gap-2">
              <History className="w-4 h-4" /> Lịch sử giao dịch
            </h3>
            <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
              {transactions.length} giao dịch
            </span>
          </div>
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-white sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-4 font-medium text-slate-500">Mã GD</th>
                  <th className="p-4 font-medium text-slate-500">Thời gian</th>
                  <th className="p-4 font-medium text-slate-500">Loại giao dịch</th>
                  <th className="p-4 font-medium text-slate-500">Mô tả</th>
                  <th className="p-4 font-medium text-slate-500 text-right">Số tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sortedTransactions.map((t, idx) => {
                  const isMoneyIn = [
                    TransactionType.INTEREST_IN, 
                    TransactionType.PRINCIPAL_IN, 
                    TransactionType.LIQUIDATION_IN, 
                    TransactionType.PARTIAL_PAYMENT
                  ].includes(t.type);

                  // ✅ FIX: Guard date trước khi truyền vào Date()
                  const txDate = t.date ? new Date(t.date) : null;

                  return (
                    <tr key={t.id ?? `tx-${idx}`} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-mono text-slate-500 text-xs">{t.id}</td>
                      <td className="p-4 text-slate-600">
                        <div className="font-medium">
                          {txDate ? txDate.toLocaleDateString('vi-VN') : '—'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {txDate ? txDate.toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) : ''}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                          isMoneyIn 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                            : 'bg-red-50 text-red-700 border-red-100'
                        }`}>
                          {isMoneyIn ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {t.type}
                        </span>
                      </td>
                      <td className="p-4 text-slate-700 max-w-[200px] truncate" title={t.description}>
                        {t.ticketId && <span className="font-mono font-bold text-xs mr-2 bg-slate-100 px-1 rounded">{t.ticketId}</span>}
                        {t.description}
                      </td>
                      {/* ✅ FIX: Guard amount trước toLocaleString — đây là dòng 256 gây crash */}
                      <td className={`p-4 text-right font-mono font-bold ${isMoneyIn ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isMoneyIn ? '+' : '-'}{(t.amount ?? 0).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {transactions.length === 0 && (
              <div className="p-12 text-center text-slate-400">Chưa có giao dịch nào.</div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg shadow-blue-200">
            <p className="text-blue-100 text-sm font-medium mb-1">Tổng tiền đang cho vay</p>
            <h3 className="text-3xl font-bold">
              {tickets
                .filter(t => t.status === TicketStatus.ACTIVE)
                // ✅ FIX: Guard loanAmount
                .reduce((sum, t) => sum + (t.loanAmount ?? 0), 0)
                .toLocaleString('vi-VN')}
              <span className="text-lg font-normal opacity-80 ml-1">VND</span>
            </h3>
            <div className="mt-4 flex items-center gap-2 text-sm text-blue-100 bg-white/10 p-2 rounded-lg backdrop-blur-sm">
              <Calendar className="w-4 h-4" />
              <span>{tickets.filter(t => t.status === TicketStatus.ACTIVE).length} phiếu đang hoạt động</span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <h4 className="font-bold text-slate-800 mb-4">Hướng dẫn nhanh</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex gap-2">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-xs font-bold">1</div>
                <div><span className="font-semibold text-slate-800">Chuộc đồ:</span> Khách trả lại toàn bộ gốc + lãi. Hệ thống tự tách thành 2 giao dịch.</div>
              </li>
              <li className="flex gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 text-xs font-bold">2</div>
                <div><span className="font-semibold text-slate-800">Thế thêm:</span> Đưa thêm tiền cho khách, tăng nợ gốc.</div>
              </li>
              <li className="flex gap-2">
                <div className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0 text-xs font-bold">3</div>
                <div><span className="font-semibold text-slate-800">Đóng lãi:</span> Chỉ thu tiền lãi, gốc giữ nguyên.</div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-xl font-bold text-slate-800">Tạo giao dịch mới</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <ChevronRight className="w-6 h-6 rotate-90" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form onSubmit={handleSubmit} className="space-y-6">
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">1. Chọn phiếu cầm đồ (Đang hoạt động)</label>
                  
                  {!selectedTicketId ? (
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text"
                        placeholder="Tìm mã phiếu, tên khách, tài sản..."
                        className="w-full border border-slate-300 rounded-lg pl-9 pr-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                        value={ticketSearch}
                        onChange={(e) => setTicketSearch(e.target.value)}
                        autoFocus
                      />
                      {ticketSearch && (
                        <div className="mt-2 border border-slate-200 rounded-lg max-h-48 overflow-y-auto">
                          {filteredActiveTickets.length > 0 ? filteredActiveTickets.map(t => {
                            const cust = customers.find(c => c.id === t.customerId);
                            return (
                              <div 
                                key={t.id}
                                onClick={() => handleSelectTicket(t.id)}
                                className="p-3 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-0 flex justify-between items-center"
                              >
                                <div>
                                  <div className="font-bold text-slate-800 flex items-center gap-2">
                                    {t.id} <span className="font-normal text-slate-500 text-sm">- {cust?.name}</span>
                                  </div>
                                  <div className="text-xs text-slate-500">{t.assetName}</div>
                                </div>
                                {/* ✅ FIX: Guard loanAmount */}
                                <div className="font-mono font-medium text-emerald-600">
                                  {(t.loanAmount ?? 0).toLocaleString('vi-VN')}
                                </div>
                              </div>
                            );
                          }) : (
                            <div className="p-4 text-center text-sm text-slate-500">Không tìm thấy phiếu nào</div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-emerald-600 shadow-sm border border-emerald-100">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{selectedTicket?.id} - {selectedCustomer?.name}</p>
                          <p className="text-sm text-slate-600">{selectedTicket?.assetName}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Đang vay</p>
                        {/* ✅ FIX: Guard loanAmount */}
                        <p className="font-mono font-bold text-emerald-700 text-lg">
                          {(selectedTicket?.loanAmount ?? 0).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <button type="button" onClick={() => setSelectedTicketId('')} className="ml-4 text-slate-400 hover:text-red-500">
                        Thay đổi
                      </button>
                    </div>
                  )}
                </div>

                {selectedTicketId && (
                  <div className="animate-fadeIn space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">2. Chọn loại giao dịch</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { id: 'REDEEM', label: 'Chuộc đồ', icon: CheckCircle2 },
                          { id: 'TOPUP', label: 'Thế thêm', icon: ArrowUpRight },
                          { id: 'INTEREST', label: 'Đóng lãi', icon: Banknote },
                          { id: 'PAY_PRINCIPAL', label: 'Trả bớt gốc', icon: ArrowDownLeft },
                        ].map((action) => (
                          <button
                            key={action.id}
                            type="button"
                            onClick={() => handleActionTypeChange(action.id as ActionType)}
                            className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-2 transition-all ${
                              actionType === action.id 
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-500' 
                                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                            }`}
                          >
                            <action.icon className={`w-5 h-5 ${actionType === action.id ? 'text-emerald-600' : 'text-slate-400'}`} />
                            <span className="text-xs font-bold">{action.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div className="flex flex-col gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Ngày giao dịch</label>
                          <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input 
                              type="date" required
                              className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-700"
                              value={customTransactionDate}
                              onChange={(e) => setCustomTransactionDate(e.target.value)}
                            />
                          </div>
                        </div>

                        {actionType === 'REDEEM' ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <MoneyInput label="Tiền gốc thu về (VND)" value={amount} onChange={setAmount} required />
                            <MoneyInput label="Tiền lãi thu về (VND)" value={interestAmount} onChange={setInterestAmount} placeholder="0" className="text-emerald-600" />
                            <div className="md:col-span-2 pt-2 border-t border-slate-200">
                              <div className="flex justify-between items-center text-sm font-bold">
                                <span>Tổng khách phải trả:</span>
                                <span className="text-xl text-emerald-700">{(amount + interestAmount).toLocaleString('vi-VN')} VND</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <MoneyInput label="Số tiền giao dịch (VND)" value={amount} onChange={setAmount} required />
                        )}

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú (Tùy chọn)</label>
                          <input 
                            type="text"
                            className="w-full border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                            placeholder="Ví dụ: Khách trả tiền mặt..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </div>

                        <div className="border-t border-slate-200 pt-3 mt-1">
                          <p className="text-xs font-bold text-slate-500 uppercase mb-2">Dự kiến sau giao dịch</p>
                          <div className="flex justify-between items-center text-sm">
                            <span>Trạng thái phiếu:</span>
                            <span className={`font-bold ${actionType === 'REDEEM' ? 'text-emerald-600' : 'text-blue-600'}`}>
                              {actionType === 'REDEEM' ? 'Đã chuộc (Đóng phiếu)' : 'Đang cầm (Hoạt động)'}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-sm mt-1">
                            <span>Dư nợ gốc mới:</span>
                            {/* ✅ FIX: Guard loanAmount trong preview */}
                            <span className="font-mono font-bold">
                              {actionType === 'REDEEM' ? '0'
                                : actionType === 'TOPUP' ? ((selectedTicket!.loanAmount ?? 0) + amount).toLocaleString('vi-VN')
                                : actionType === 'PAY_PRINCIPAL' ? ((selectedTicket!.loanAmount ?? 0) - amount).toLocaleString('vi-VN')
                                : (selectedTicket!.loanAmount ?? 0).toLocaleString('vi-VN')
                              } VND
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 text-slate-500 font-medium hover:bg-slate-100 rounded-lg">
                        Hủy bỏ
                      </button>
                      <button 
                        type="submit"
                        disabled={!selectedTicketId || totalPayment <= 0}
                        className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Xác nhận
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionManager;