import React, { useState, useEffect, useMemo } from 'react';
import { PawnTicket, TicketStatus, Customer, TransactionType, Transaction, ShopSettings } from '../types';
import { Plus, Search, X, Pencil, Trash2, AlertTriangle, Calendar, ChevronDown, UserPlus, History } from 'lucide-react';
import MoneyInput from './MoneyInput';

interface TicketManagerProps {
  tickets: PawnTicket[];
  customers: Customer[];
  transactions: Transaction[];
  onAddTicket: (ticket: PawnTicket, afterSave?: (ticketId: string) => void) => void;
  onUpdateTicket: (ticket: PawnTicket) => void;
  onDeleteTicket: (id: string) => void;
  onAddTransaction: (transaction: Transaction) => void;
  onAddCustomer: (customer: Customer) => void;
}

const TicketManager: React.FC<TicketManagerProps> = ({ tickets, customers, transactions, onAddTicket, onUpdateTicket, onDeleteTicket, onAddTransaction, onAddCustomer }) => {
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [ticketToDelete, setTicketToDelete] = useState<string | null>(null);
  const [viewingTicket, setViewingTicket] = useState<PawnTicket | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<TicketStatus | 'ALL'>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');

  const [customTicketId, setCustomTicketId] = useState('');
  const [customStartDate, setCustomStartDate] = useState(''); 
  const [customerId, setCustomerId] = useState('');
  const [assetName, setAssetName] = useState('');
  const [weight, setWeight] = useState('');
  const [quality, setQuality] = useState('');
  const [notes, setNotes] = useState('');
  const [loanAmount, setLoanAmount] = useState<number>(0);
  const [interestRate, setInterestRate] = useState<number>(3);
  const [currentStatus, setCurrentStatus] = useState<TicketStatus>(TicketStatus.ACTIVE);
  const [isIdLocked, setIsIdLocked] = useState(false);
  
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [idError, setIdError] = useState('');

  useEffect(() => { if (!showModal) resetForm(); }, [showModal]);

  useEffect(() => {
    if (customTicketId.trim() && !isEditing) {
      const exists = tickets.some(t => t.id.trim().toUpperCase() === customTicketId.trim().toUpperCase());
      setIdError(exists ? 'Mã phiếu đã tồn tại' : '');
    } else setIdError('');
  }, [customTicketId, tickets, isEditing]);

  const resetForm = () => {
    setCustomTicketId('');
    setCustomStartDate(new Date().toISOString().split('T')[0]);
    setCustomerSearchQuery('');
    setCustomerId('');
    setAssetName('');
    setWeight('');
    setQuality('');
    setNotes('');
    setLoanAmount(0);
    setInterestRate(3);
    setIsEditing(false);
    setCurrentStatus(TicketStatus.ACTIVE);
    setIsIdLocked(false);
  };

  const generateAutoId = () => `PT${Date.now().toString().slice(-8)}`;

  const groupedTickets = useMemo(() => {
    const filtered = tickets.filter(t => {
      // ✅ FIX: Guard tất cả các field có thể null/undefined từ DB trước khi gọi string methods
      const ticketId = t.id ?? '';
      const ticketAsset = t.assetName ?? '';
      const ticketStart = t.startDate ?? '';
      const c = customers.find(cust => cust.id === t.customerId);
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        ticketId.toLowerCase().includes(search) ||
        ticketAsset.toLowerCase().includes(search) ||
        (c?.name ?? '').toLowerCase().includes(search);

      const matchesStatus = filterStatus === 'ALL' || t.status === filterStatus;
      const matchesMonth = selectedMonth === 'ALL' || ticketStart.startsWith(selectedMonth);
      const matchesDate = !selectedDate || ticketStart.startsWith(selectedDate);

      return matchesSearch && matchesStatus && matchesMonth && matchesDate;
    });

    const groups: Record<string, { tickets: PawnTicket[], total: number }> = {};
    
    filtered.forEach(t => {
      // ✅ FIX: Guard startDate trước khi truyền vào Date constructor
      const date = new Date(t.startDate ?? new Date());
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!groups[monthKey]) {
        groups[monthKey] = { tickets: [], total: 0 };
      }
      groups[monthKey].tickets.push(t);
      groups[monthKey].total += t.loanAmount ?? 0;
    });
    
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [tickets, customers, searchTerm, filterStatus, selectedMonth, selectedDate]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    // ✅ FIX: Guard startDate trước substring
    tickets.forEach(t => { if (t.startDate) months.add(t.startDate.substring(0, 7)); });
    return Array.from(months).sort().reverse();
  }, [tickets]);

  const handleEdit = (ticket: PawnTicket) => {
    setIsEditing(true);
    setCustomTicketId(ticket.id);
    setCustomStartDate((ticket.startDate ?? '').split('T')[0]);
    const customer = customers.find(c => c.id === ticket.customerId);
    setCustomerSearchQuery(customer?.name || '');
    setCustomerId(ticket.customerId ?? '');
    setAssetName(ticket.assetName ?? '');
    setWeight(ticket.weight ?? '');
    setQuality(ticket.quality ?? '');
    setNotes(ticket.notes || '');
    setLoanAmount(ticket.loanAmount ?? 0);
    setInterestRate(ticket.interestRate ?? 3);
    setCurrentStatus(ticket.status);
    setIsIdLocked(true);
    setShowModal(true);
  };

  const createNewCustomer = (name: string): string => {
    const newId = `C${Date.now()}`;
    onAddCustomer({ 
      id: newId, 
      name: name.trim(), 
      phone: '', 
      identityCard: '', 
      address: '', 
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=3b82f6&color=fff` 
    });
    return newId;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTicketId.trim() || (idError && !isEditing)) return;

    let finalCustomerId = customerId;
    if (!finalCustomerId && customerSearchQuery.trim()) {
        const existing = customers.find(c => c.name.toLowerCase() === customerSearchQuery.trim().toLowerCase());
        if (existing) {
          finalCustomerId = existing.id;
        } else if (window.confirm(`Khách hàng "${customerSearchQuery}" chưa có trong hệ thống. Bạn có muốn tạo mới khách hàng này và lưu phiếu không?`)) {
          finalCustomerId = createNewCustomer(customerSearchQuery);
        } else {
          return;
        }
    }

    if (!finalCustomerId) {
      alert("Vui lòng chọn hoặc nhập tên khách hàng");
      return;
    }

    const ticketData: PawnTicket = {
      id: customTicketId.trim().toUpperCase(),
      customerId: finalCustomerId,
      assetName, weight, quality, notes,
      loanAmount, interestRate,
      startDate: new Date(customStartDate).toISOString(),
      endDate: new Date(new Date(customStartDate).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      status: currentStatus
    };
    
    isEditing ? onUpdateTicket(ticketData) : onAddTicket(ticketData);
    
    if (!isEditing) {
      onAddTransaction({ 
        id: `TR${Date.now()}`, 
        ticketId: ticketData.id, 
        type: TransactionType.LOAN_OUT, 
        amount: loanAmount, 
        date: ticketData.startDate, 
        description: `Cho vay theo hợp đồng ${ticketData.id}` 
      });
    }
    
    setShowModal(false);
  };

  const filteredCustomerOptions = useMemo(() => {
    if (!customerSearchQuery) return [];
    return customers.filter(c => 
      // ✅ FIX: Guard name và phone
      (c.name ?? '').toLowerCase().includes(customerSearchQuery.toLowerCase()) || 
      (c.phone ?? '').includes(customerSearchQuery)
    );
  }, [customers, customerSearchQuery]);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Quản lý phiếu cầm</h2>
          <p className="text-sm text-slate-500 mt-1">Lịch sử phiếu cầm đồ được phân nhóm theo tháng</p>
        </div>
        <div className="flex flex-col gap-2">
          <button 
            onClick={() => { resetForm(); setIsEditing(true); setShowModal(true); }} 
            className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2 rounded-xl shadow-lg shadow-amber-100 flex items-center gap-2 font-semibold transition-all active:scale-95 text-sm"
          >
            <Pencil className="w-4 h-4" /> Cập nhật phiếu cũ
          </button>
          <button 
            onClick={() => { resetForm(); setIsEditing(false); setShowModal(true); }} 
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-blue-200 flex items-center gap-2 font-semibold transition-all active:scale-95"
          >
            <Plus className="w-5 h-5" /> Lập phiếu mới (Cho vay)
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
        <div className="relative w-full lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm mã phiếu, khách hàng..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-medium" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <div className="w-full">
          <select className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700" value={selectedMonth} onChange={(e) => { setSelectedMonth(e.target.value); setSelectedDate(''); }}>
             <option value="ALL">Tất cả tháng</option>
             {availableMonths.map(m => <option key={m} value={m}>Tháng {m.split('-')[1]}/{m.split('-')[0]}</option>)}
          </select>
        </div>
        <div className="w-full relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input 
            type="date" 
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500" 
            value={selectedDate} 
            onChange={(e) => { setSelectedDate(e.target.value); if (e.target.value) setSelectedMonth('ALL'); }} 
          />
        </div>
        <div className="w-full">
          <select className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)}>
             <option value="ALL">Tất cả trạng thái</option>
             <option value={TicketStatus.ACTIVE}>Đang cầm</option>
             <option value={TicketStatus.REDEEMED}>Đã chuộc</option>
             <option value={TicketStatus.OVERDUE}>Quá hạn</option>
             <option value={TicketStatus.LIQUIDATED}>Đã thanh lý</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
            <tr>
              <th className="p-4">Phiếu</th>
              <th className="p-4">Khách hàng</th>
              <th className="p-4">Tài sản</th>
              <th className="p-4 text-right">Số tiền cho vay</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {groupedTickets.length > 0 ? groupedTickets.map(([monthKey, group]) => (
              <React.Fragment key={monthKey}>
                <tr className="bg-slate-50/80">
                  <td colSpan={6} className="px-4 py-3 border-y border-slate-100">
                    <div className="flex justify-between items-center">
                       <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-blue-500" />
                          <span className="font-bold text-slate-700 uppercase tracking-tight">
                            Tháng {monthKey.split('-')[1]}/{monthKey.split('-')[0]}
                          </span>
                       </div>
                       <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">TỔNG TIỀN CHO VAY:</span>
                          <span className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">
                             {group.total.toLocaleString('vi-VN')} đ
                          </span>
                       </div>
                    </div>
                  </td>
                </tr>
                {group.tickets.map((t, idx) =>  {
                  const customer = customers.find(c => c.id === t.customerId);
                  return (
                    <tr key={t.id ?? `ticket-${idx}`} className="hover:bg-blue-50/30 transition-colors group cursor-pointer" onClick={() => setViewingTicket(t)}>
                      <td className="p-4">
                        <span className="font-bold text-slate-900 block">#{t.id}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{new Date(t.startDate ?? new Date()).toLocaleDateString('vi-VN')}</span>
                      </td>
                      <td className="p-4 font-semibold text-slate-700">{customer?.name || 'Khách lẻ'}</td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-700">{t.assetName}</div>
                        <div className="text-[10px] text-slate-400">{t.weight} - {t.quality}</div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="font-bold text-blue-600">{(t.loanAmount ?? 0).toLocaleString('vi-VN')} đ</div>
                        <div className="text-[10px] text-slate-400">Lãi {t.interestRate}%</div>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                          t.status === TicketStatus.ACTIVE ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                          t.status === TicketStatus.REDEEMED ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 
                          'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}>{t.status}</span>
                      </td>
                      <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(t)} className="p-2 hover:bg-amber-50 text-amber-600 rounded-lg" title="Sửa"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => setTicketToDelete(t.id)} className="p-2 hover:bg-rose-50 text-rose-600 rounded-lg" title="Xóa"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            )) : (
              <tr>
                <td colSpan={6} className="p-12 text-center text-slate-400 italic font-medium">
                  Không tìm thấy dữ liệu phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 overflow-y-auto max-h-[90vh] animate-fadeIn">
            <div className="flex justify-between items-center mb-6">
               <h3 className="text-xl font-bold text-slate-800 tracking-tight">{isEditing ? 'Sửa thông tin phiếu' : 'Lập phiếu cho vay mới'}</h3>
               <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-2"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-400 uppercase tracking-widest"><span>Mã Phiếu</span> {!isEditing && <button type="button" onClick={() => setCustomTicketId(generateAutoId())} className="text-blue-600">Gợi ý mã</button>}</div>
                  <input type="text" required readOnly={isIdLocked} className={`w-full p-2.5 bg-slate-50 border rounded-xl font-bold ${idError ? 'border-rose-300' : 'border-slate-200'} focus:ring-2 focus:ring-blue-500`} value={customTicketId} onChange={(e) => setCustomTicketId(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Ngày Cho Vay</label>
                  <input type="date" required className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Khách Hàng</label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Tên khách hoặc SĐT..." 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500" 
                    value={customerSearchQuery} 
                    onChange={(e) => { setCustomerSearchQuery(e.target.value); setShowCustomerDropdown(true); setCustomerId(''); }} 
                    onFocus={() => setShowCustomerDropdown(true)} 
                  />
                  {showCustomerDropdown && customerSearchQuery && (
                    <div className="absolute top-full left-0 w-full bg-white border border-slate-100 rounded-xl shadow-xl z-50 max-h-56 overflow-y-auto mt-1 border-slate-200">
                      {!customers.some(c => (c.name ?? '').toLowerCase() === customerSearchQuery.toLowerCase()) && (
                        <div 
                          onClick={() => { const newId = createNewCustomer(customerSearchQuery); setCustomerId(newId); setShowCustomerDropdown(false); }} 
                          className="p-3 hover:bg-blue-50 cursor-pointer border-b border-slate-100 flex items-center gap-2 text-blue-600 font-bold text-sm"
                        >
                          <UserPlus className="w-4 h-4" /> Thêm khách mới: "{customerSearchQuery}"
                        </div>
                      )}
                      {filteredCustomerOptions.map(c => (
                        <div 
                          key={c.id} 
                          onClick={() => { setCustomerId(c.id); setCustomerSearchQuery(c.name); setShowCustomerDropdown(false); }} 
                          className="p-3 hover:bg-slate-50 cursor-pointer border-b last:border-0 font-semibold text-sm flex justify-between items-center"
                        >
                          <span>{c.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{c.phone}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Thông Tin Tài Sản</label>
                <input type="text" required placeholder="Tên tài sản (VD: Dây chuyền, Nhẫn, iPhone...)" className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500" value={assetName} onChange={(e) => setAssetName(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Khối lượng</label>
                    <input type="text" placeholder="VD: 5 chỉ, 2 cây, 150g..." className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500" value={weight} onChange={(e) => setWeight(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chất lượng</label>
                    <input type="text" placeholder="VD: Vàng 18K, 99%, Trầy nhẹ..." className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500" value={quality} onChange={(e) => setQuality(e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <MoneyInput label="Số Tiền Cho Vay" value={loanAmount} onChange={setLoanAmount} required />
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Lãi Suất (%/tháng)</label>
                  <input type="number" step="0.1" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-rose-600 focus:ring-2 focus:ring-blue-500" value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1 p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
                  <label className="text-[11px] font-bold text-blue-600 uppercase tracking-widest block mb-2 text-center">Trạng Thái Hiện Tại</label>
                  <select 
                    className="w-full p-3 bg-white border border-blue-200 rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                    value={currentStatus}
                    onChange={(e) => setCurrentStatus(e.target.value as TicketStatus)}
                  >
                    {Object.values(TicketStatus).map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 text-slate-500 font-bold text-sm hover:bg-slate-50 rounded-xl">Hủy bỏ</button>
                <button type="submit" disabled={!!idError} className={`flex-1 py-3 text-white font-bold rounded-xl shadow-lg text-sm active:scale-95 transition-transform ${isEditing ? 'bg-amber-500 shadow-amber-200' : 'bg-blue-600 shadow-blue-200'}`}>
                  {isEditing ? 'CẬP NHẬT PHIẾU CŨ' : 'LẬP PHIẾU MỚI (CHO VAY)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {ticketToDelete && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center animate-fadeIn shadow-2xl">
             <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
             <h3 className="text-lg font-bold text-slate-800">Xác nhận xóa phiếu?</h3>
             <p className="text-slate-500 text-sm mt-2 mb-6">Dữ liệu sẽ bị xóa vĩnh viễn khỏi hệ thống.</p>
             <div className="flex gap-3">
                <button onClick={() => setTicketToDelete(null)} className="flex-1 py-2.5 font-bold text-slate-400 hover:text-slate-600">Hủy</button>
                <button onClick={() => {onDeleteTicket(ticketToDelete); setTicketToDelete(null);}} className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl font-bold shadow-lg shadow-rose-200">Xóa vĩnh viễn</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketManager;