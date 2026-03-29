import React, { useState } from 'react';
import { PawnTicket, TicketStatus, Transaction, TransactionType, Customer } from '../types';
import { ShoppingBag, AlertTriangle, Archive, DollarSign, PackagePlus, Scale, Award, Search, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import MoneyInput from './MoneyInput';

interface LiquidationManagerProps {
  tickets: PawnTicket[];
  customers: Customer[];
  onUpdateTicket: (ticket: PawnTicket) => void;
  onAddTransaction: (transaction: Transaction) => void;
  // ✅ FIX: Thêm tham số afterSave callback — Transaction chỉ INSERT sau khi Ticket đã lưu thành công
  onAddTicket: (ticket: PawnTicket, afterSave?: (ticketId: string) => void) => void;
}

const LiquidationManager: React.FC<LiquidationManagerProps> = ({ tickets, customers, onUpdateTicket, onAddTransaction, onAddTicket }) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'overdue' | 'sold'>('inventory');
  const [searchTerm, setSearchTerm] = useState('');
  
  // States for Modals
  const [showSellModal, setShowSellModal] = useState(false);
  const [ticketToSell, setTicketToSell] = useState<PawnTicket | null>(null);
  const [sellPrice, setSellPrice] = useState<number>(0);
  
  const [showImportModal, setShowImportModal] = useState(false);
  const [moveConfirmTicket, setMoveConfirmTicket] = useState<PawnTicket | null>(null);
  
  // Import Form State
  const [importAssetName, setImportAssetName] = useState('');
  const [importWeight, setImportWeight] = useState('');
  const [importQuality, setImportQuality] = useState('');
  const [importCost, setImportCost] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const overdueTickets = tickets.filter(t => t.status === TicketStatus.OVERDUE);
  const inventoryTickets = tickets.filter(t => t.status === TicketStatus.LIQUIDATED);
  const soldTickets = tickets.filter(t => t.status === TicketStatus.SOLD);

  const filterTickets = (list: PawnTicket[]) => {
      return list.filter(t => 
        t.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
        t.assetName.toLowerCase().includes(searchTerm.toLowerCase())
      );
  };

  const displayedTickets = filterTickets(
      activeTab === 'overdue' ? overdueTickets : 
      activeTab === 'inventory' ? inventoryTickets : 
      soldTickets
  ).sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

  const handleOpenMoveConfirmation = (e: React.MouseEvent, ticket: PawnTicket) => {
      e.preventDefault();
      e.stopPropagation(); 
      setMoveConfirmTicket(ticket);
  };

  const handleConfirmMove = () => {
      if(moveConfirmTicket) {
          onUpdateTicket({
              ...moveConfirmTicket,
              status: TicketStatus.LIQUIDATED,
              endDate: new Date().toISOString()
          });
          setMoveConfirmTicket(null);
      }
  };

  const openSellModal = (e: React.MouseEvent, ticket: PawnTicket) => {
      e.preventDefault();
      e.stopPropagation();
      setTicketToSell(ticket);
      setSellPrice(ticket.loanAmount);
      setShowSellModal(true);
  };

  const confirmSell = () => {
      if(ticketToSell && sellPrice > 0) {
          onUpdateTicket({
              ...ticketToSell,
              status: TicketStatus.SOLD,
              endDate: new Date().toISOString()
          });
          const tx: Transaction = {
              id: `TR_LIQ_${Date.now()}`,
              ticketId: ticketToSell.id,
              type: TransactionType.LIQUIDATION_IN,
              amount: sellPrice,
              date: new Date().toISOString(),
              description: `Bán thanh lý: ${ticketToSell.assetName} (Phiếu ${ticketToSell.id})`
          };
          onAddTransaction(tx);
          setShowSellModal(false);
          setTicketToSell(null);
          setSellPrice(0);
      }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (isSubmitting) return;
      setIsSubmitting(true);

      const ticketId = `EXT_${Date.now()}`;
      const now = new Date().toISOString();

      const newTicket: PawnTicket = {
          id: ticketId,
          customerId: undefined as any, // ✅ FIX: Dùng undefined → SQL Server nhận NULL, không vi phạm FK
          assetName: importAssetName,
          weight: importWeight,
          quality: importQuality,
          loanAmount: importCost,
          interestRate: 0,
          startDate: now,
          endDate: now,
          status: TicketStatus.LIQUIDATED
      };

      // ✅ FIX: Tạo transaction SAU KHI ticket đã được lưu thành công vào DB
      // Truyền callback vào onAddTicket để đảm bảo thứ tự: Ticket INSERT trước, Transaction INSERT sau
      onAddTicket(newTicket, (savedTicketId: string) => {
          onAddTransaction({
              id: `TR_PURCHASE_${Date.now()}`,
              ticketId: savedTicketId,
              type: TransactionType.LOAN_OUT,
              amount: importCost,
              date: now,
              description: `Nhập hàng ngoài: ${importAssetName}`
          });
      });

      setShowImportModal(false);
      setImportAssetName('');
      setImportWeight('');
      setImportQuality('');
      setImportCost(0);
      setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <ShoppingBag className="w-8 h-8 text-amber-600" />
                Kho Thanh Lý
            </h2>
            <p className="text-sm text-slate-500 mt-1">Quản lý tài sản quá hạn và bán hàng thanh lý</p>
        </div>
        <button 
          onClick={() => setShowImportModal(true)}
          className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm active:scale-95"
        >
          <PackagePlus className="w-5 h-5" />
          Nhập hàng ngoài
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div onClick={() => setActiveTab('overdue')} className={`p-4 rounded-xl border cursor-pointer transition-all ${activeTab === 'overdue' ? 'bg-rose-50 border-rose-200 ring-2 ring-rose-100 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-rose-100 text-rose-600 rounded-lg"><AlertTriangle className="w-5 h-5" /></div>
                  <span className="font-semibold text-slate-700">Quá hạn</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{overdueTickets.length}</p>
          </div>
          <div onClick={() => setActiveTab('inventory')} className={`p-4 rounded-xl border cursor-pointer transition-all ${activeTab === 'inventory' ? 'bg-amber-50 border-amber-200 ring-2 ring-amber-100 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-amber-100 text-amber-600 rounded-lg"><Archive className="w-5 h-5" /></div>
                  <span className="font-semibold text-slate-700">Trong kho</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{inventoryTickets.length}</p>
          </div>
          <div onClick={() => setActiveTab('sold')} className={`p-4 rounded-xl border cursor-pointer transition-all ${activeTab === 'sold' ? 'bg-emerald-50 border-emerald-200 ring-2 ring-emerald-100 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
              <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><DollarSign className="w-5 h-5" /></div>
                  <span className="font-semibold text-slate-700">Đã bán</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{soldTickets.length}</p>
          </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px] flex flex-col">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between gap-4 bg-slate-50">
              <div className="flex gap-2 overflow-x-auto">
                 <button onClick={() => setActiveTab('overdue')} className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === 'overdue' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-200'}`}>Cần xử lý</button>
                 <button onClick={() => setActiveTab('inventory')} className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === 'inventory' ? 'bg-amber-500 text-white' : 'text-slate-600 hover:bg-slate-200'}`}>Kho hàng</button>
                 <button onClick={() => setActiveTab('sold')} className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${activeTab === 'sold' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-200'}`}>Đã bán</button>
              </div>
              <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="text" placeholder="Tìm kiếm tài sản..." className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
          </div>

          <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 font-medium border-b border-slate-100">
                    <tr>
                        <th className="p-4">Mã phiếu / SP</th>
                        <th className="p-4">Tài sản & Chi tiết</th>
                        <th className="p-4">Giá vốn</th>
                        <th className="p-4">Ngày nhập</th>
                        <th className="p-4 text-right">Thao tác</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                    {displayedTickets.length > 0 ? displayedTickets.map(item => {
                        const customer = customers.find(c => c.id === item.customerId);
                        return (
                            <tr key={item.id} className="hover:bg-slate-50 group">
                                <td className="p-4 font-mono font-medium text-slate-700">{item.id}</td>
                                <td className="p-4">
                                    <div className="font-bold text-slate-800">{item.assetName}</div>
                                    <div className="flex gap-2 mt-1 text-xs text-slate-500">
                                        <span className="bg-slate-100 px-1.5 py-0.5 rounded flex items-center gap-1"><Scale className="w-3 h-3"/> {item.weight || 'N/A'}</span>
                                        <span className="bg-slate-100 px-1.5 py-0.5 rounded flex items-center gap-1"><Award className="w-3 h-3"/> {item.quality || 'N/A'}</span>
                                    </div>
                                    {customer && activeTab === 'overdue' && (
                                        <div className="text-xs text-rose-500 mt-1">Khách: {customer.name}</div>
                                    )}
                                </td>
                                <td className="p-4 font-mono text-slate-700">{item.loanAmount.toLocaleString('vi-VN')}</td>
                                <td className="p-4 text-slate-500">{new Date(item.startDate).toLocaleDateString('vi-VN')}</td>
                                <td className="p-4 text-right">
                                    {activeTab === 'overdue' && (
                                        <button type="button" onClick={(e) => handleOpenMoveConfirmation(e, item)} className="relative z-10 bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded text-xs font-bold shadow-sm transition-colors flex items-center gap-1 ml-auto active:scale-95 cursor-pointer">
                                            Vào kho <ArrowRight className="w-3 h-3" />
                                        </button>
                                    )}
                                    {activeTab === 'inventory' && (
                                        <button type="button" onClick={(e) => openSellModal(e, item)} className="relative z-10 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded text-xs font-bold shadow-sm transition-colors flex items-center gap-1 ml-auto active:scale-95 cursor-pointer">
                                            <DollarSign className="w-3 h-3" /> Bán ngay
                                        </button>
                                    )}
                                    {activeTab === 'sold' && (
                                        <span className="text-emerald-600 font-bold text-xs bg-emerald-50 px-2 py-1 rounded flex items-center gap-1 justify-end w-fit ml-auto border border-emerald-100">
                                            <CheckCircle2 className="w-3 h-3" /> Đã bán
                                        </span>
                                    )}
                                </td>
                            </tr>
                        );
                    }) : (
                        <tr>
                            <td colSpan={5} className="p-12 text-center text-slate-400 italic">Không có dữ liệu trong mục này.</td>
                        </tr>
                    )}
                </tbody>
              </table>
          </div>
      </div>

      {moveConfirmTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-fadeIn">
                <div className="flex items-center gap-3 text-amber-600 mb-4">
                    <AlertCircle className="w-8 h-8" />
                    <h3 className="text-xl font-bold text-slate-800">Xác nhận vào kho</h3>
                </div>
                <p className="text-slate-600 mb-6 leading-relaxed">
                    Bạn có chắc chắn muốn chuyển tài sản <span className="font-bold text-slate-800">{moveConfirmTicket.assetName}</span> (Phiếu {moveConfirmTicket.id}) vào kho thanh lý? 
                    <br/><br/>
                    <span className="text-xs text-slate-500 italic">* Hành động này sẽ đánh dấu tài sản đã sẵn sàng để bán thanh lý.</span>
                </p>
                <div className="flex gap-3">
                    <button type="button" onClick={() => setMoveConfirmTicket(null)} className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy</button>
                    <button type="button" onClick={handleConfirmMove} className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold shadow-sm shadow-amber-100">Xác nhận vào kho</button>
                </div>
            </div>
        </div>
      )}

      {showSellModal && ticketToSell && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-fadeIn">
                <div className="flex items-center gap-3 text-emerald-600 mb-4">
                    <DollarSign className="w-8 h-8" />
                    <h3 className="text-xl font-bold text-slate-800">Bán thanh lý tài sản</h3>
                </div>
                <div className="space-y-4 mb-6">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                        <div className="text-xs text-slate-500 uppercase font-bold mb-1">Tài sản</div>
                        <div className="font-bold text-slate-800">{ticketToSell.assetName}</div>
                        <div className="text-xs text-slate-500 mt-1">Giá vốn: {ticketToSell.loanAmount.toLocaleString('vi-VN')} đ</div>
                    </div>
                    <div>
                        <MoneyInput label="Giá bán thực tế" value={sellPrice} onChange={setSellPrice} required />
                        <p className="text-[10px] text-slate-400 mt-1 italic">* Lợi nhuận = Giá bán - Giá vốn</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button type="button" onClick={() => setShowSellModal(false)} className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy</button>
                    <button type="button" onClick={confirmSell} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-sm shadow-emerald-100">Xác nhận bán</button>
                </div>
            </div>
        </div>
      )}

      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-fadeIn">
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2"><PackagePlus className="w-6 h-6 text-slate-600" /> Nhập hàng ngoài</h3>
                <form onSubmit={handleImportSubmit} className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tên tài sản <span className="text-red-500">*</span></label>
                        <input type="text" required className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-slate-500" value={importAssetName} onChange={(e) => setImportAssetName(e.target.value)} placeholder="Ví dụ: Dây chuyền vàng..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Khối lượng</label>
                            <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-slate-500" value={importWeight} onChange={(e) => setImportWeight(e.target.value)} placeholder="VD: 5 chỉ..." />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Chất lượng</label>
                            <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-slate-500" value={importQuality} onChange={(e) => setImportQuality(e.target.value)} placeholder="VD: 18K, 99%..." />
                        </div>
                    </div>
                    <div>
                        <MoneyInput label="Giá vốn (Tiền bỏ ra)" value={importCost} onChange={setImportCost} required />
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setShowImportModal(false)} className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Hủy</button>
                        <button type="submit" disabled={isSubmitting} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold disabled:opacity-60">
                            {isSubmitting ? 'Đang lưu...' : 'Nhập kho'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default LiquidationManager;