import React, { useState } from 'react';
import { Customer, PawnTicket, TicketStatus } from '../types';
import { Plus, Search, User, MapPin, Phone, CreditCard, X, Pencil, Trash2, AlertTriangle, History, FileText, Calendar as CalendarIcon, Tag } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

interface CustomerManagerProps {
  customers: Customer[];
  tickets: PawnTicket[];
  onAddCustomer: (customer: Customer) => void;
  onUpdateCustomer: (customer: Customer) => void;
  onDeleteCustomer: (customerId: string) => void;
}

const CustomerManager: React.FC<CustomerManagerProps> = ({ customers = [], tickets = [], onAddCustomer, onUpdateCustomer, onDeleteCustomer }) => {
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingHistoryCustomer, setViewingHistoryCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [identityCard, setIdentityCard] = useState('');

  // ✅ FIX: Guard props undefined + null fields từ DB
  const safeCustomers = Array.isArray(customers) ? customers : [];
  const safeTickets = Array.isArray(tickets) ? tickets : [];

  const filteredCustomers = safeCustomers.filter(c => {
    const search = searchTerm.toLowerCase();
    return (
      (c.name ?? '').toLowerCase().includes(search) ||
      (c.phone ?? '').toLowerCase().includes(search) ||
      (c.identityCard ?? '').toLowerCase().includes(search)
    );
  });

  const getCustomerTickets = (customerId: string) => {
    return safeTickets
      .filter(t => t.customerId === customerId)
      .sort((a, b) => new Date(b.startDate ?? 0).getTime() - new Date(a.startDate ?? 0).getTime());
  };

  const handleAddNew = () => {
    setEditingCustomer(null);
    setName(''); setPhone(''); setAddress(''); setIdentityCard('');
    setShowModal(true);
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setName(customer.name ?? '');
    setPhone(customer.phone ?? '');
    setAddress(customer.address ?? '');
    setIdentityCard(customer.identityCard ?? '');
    setShowModal(true);
  };

  const confirmDelete = () => {
    if (customerToDelete) {
      onDeleteCustomer(customerToDelete.id);
      setCustomerToDelete(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCustomer) {
      onUpdateCustomer({
        ...editingCustomer,
        name, phone, address, identityCard,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`
      });
    } else {
      onAddCustomer({
        id: `C${Date.now()}`,
        name, phone, address, identityCard,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`
      });
    }
    setShowModal(false);
    setEditingCustomer(null);
    setName(''); setPhone(''); setAddress(''); setIdentityCard('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
          Danh sách khách hàng
          <span className="text-sm font-normal text-slate-500 bg-slate-200 px-2.5 py-0.5 rounded-full">
            {safeCustomers.length}
          </span>
        </h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên, SĐT, CMND..."
              className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={handleAddNew}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            Thêm khách hàng
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="p-4 font-medium text-slate-500 min-w-[200px]">Họ tên</th>
                <th className="p-4 font-medium text-slate-500 min-w-[120px]">SĐT</th>
                <th className="p-4 font-medium text-slate-500 min-w-[120px]">CMND/CCCD</th>
                <th className="p-4 font-medium text-slate-500 min-w-[200px]">Địa chỉ</th>
                <th className="p-4 font-medium text-slate-500 text-right min-w-[150px]">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length > 0 ? filteredCustomers.map((c, idx) => (
                <tr key={c.id ?? `cust-${idx}`} className="hover:bg-slate-50 transition-colors group">
                  <td className="p-4 flex items-center gap-3">
                    <img
                      src={c.avatar}
                      alt=""
                      className="w-10 h-10 rounded-full bg-slate-100"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <span className="font-medium text-slate-700">{c.name}</span>
                  </td>
                  <td className="p-4 text-slate-600 font-mono">{c.phone}</td>
                  <td className="p-4 text-slate-600 font-mono">{c.identityCard}</td>
                  <td className="p-4 text-slate-600 truncate max-w-xs" title={c.address ?? ''}>{c.address}</td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setViewingHistoryCustomer(c); }} className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg" title="Lịch sử phiếu cầm">
                        <History className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleEdit(c); }} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Sửa thông tin">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setCustomerToDelete(c); }} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Xóa khách hàng">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">Không tìm thấy khách hàng nào phù hợp.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ticket History Modal */}
      {viewingHistoryCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-fadeIn">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                  <History className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Lịch sử phiếu cầm</h3>
                  <p className="text-slate-500 text-sm">Khách hàng: <span className="font-bold text-slate-700">{viewingHistoryCustomer.name}</span></p>
                </div>
              </div>
              <button type="button" onClick={() => setViewingHistoryCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
              {getCustomerTickets(viewingHistoryCustomer.id).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {getCustomerTickets(viewingHistoryCustomer.id).map(ticket => (
                    <div key={ticket.id} className="border border-slate-200 rounded-xl p-4 hover:border-emerald-200 hover:bg-emerald-50/30 transition-all">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-400" />
                          <span className="font-bold text-slate-700">#{ticket.id}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          ticket.status === TicketStatus.ACTIVE ? 'bg-blue-100 text-blue-600' :
                          ticket.status === TicketStatus.REDEEMED ? 'bg-emerald-100 text-emerald-600' :
                          ticket.status === TicketStatus.OVERDUE ? 'bg-rose-100 text-rose-600' :
                          'bg-slate-100 text-slate-600'
                        }`}>{ticket.status}</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Tag className="w-3.5 h-3.5 text-slate-400" />
                          <span>Tài sản: <span className="font-medium text-slate-800">{ticket.assetName}</span></span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                          <span>Số tiền: <span className="font-bold text-blue-600">{formatCurrency(ticket.loanAmount ?? 0)}</span></span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span>Ngày cầm: <span className="font-medium text-slate-800">{ticket.startDate ? new Date(ticket.startDate).toLocaleDateString('vi-VN') : '—'}</span></span>
                        </div>
                        {ticket.status === TicketStatus.REDEEMED && (
                          <div className="mt-2 pt-2 border-t border-slate-100 text-xs text-emerald-600 font-medium italic">
                            Phiếu đã được tất toán thành công.
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-48 flex flex-col items-center justify-center text-slate-400">
                  <FileText className="w-12 h-12 mb-2 opacity-20" />
                  <p>Khách hàng này chưa có phiếu cầm nào.</p>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-xl">
              <button onClick={() => setViewingHistoryCustomer(null)} className="w-full px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-bold">Đóng cửa sổ</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {customerToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-fadeIn">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Xóa khách hàng {customerToDelete.name}?</h3>
              <p className="text-slate-500 text-sm mb-6">
                Hành động này sẽ xóa thông tin khách hàng khỏi hệ thống.<br/>
                <span className="text-xs text-amber-600">(Các phiếu cầm vẫn giữ lại nhưng không còn liên kết tên)</span>
              </p>
              <div className="flex gap-3 w-full">
                <button onClick={() => setCustomerToDelete(null)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy bỏ</button>
                <button onClick={confirmDelete} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium">Xóa khách hàng</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 animate-fadeIn">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800">{editingCustomer ? 'Cập nhật thông tin' : 'Thêm khách hàng mới'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" required className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-blue-500" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nguyễn Văn A" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="tel" className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-blue-500" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0912..." />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">CMND/CCCD</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="text" className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-blue-500" value={identityCard} onChange={(e) => setIdentityCard(e.target.value)} placeholder="079..." />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Địa chỉ</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <textarea rows={3} className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-blue-500" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, phường/xã..." />
                </div>
              </div>
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-sm">{editingCustomer ? 'Lưu thay đổi' : 'Tạo mới'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerManager;