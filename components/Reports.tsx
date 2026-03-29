import React from 'react';
import { Transaction, TransactionType } from '../types';
import { FileText, Download, TrendingUp, TrendingDown, Wallet, Calendar } from 'lucide-react';

interface ReportsProps {
  transactions: Transaction[];
}

const Reports: React.FC<ReportsProps> = ({ transactions }) => {
  const today = new Date().toISOString().split('T')[0];

  // ✅ FIX: Guard t.date trước khi gọi .startsWith() — DB có thể trả về null
  const todaysTransactions = transactions.filter(t => (t.date ?? '').startsWith(today));

  const totalIn = todaysTransactions
    .filter(t => [TransactionType.INTEREST_IN, TransactionType.PRINCIPAL_IN, TransactionType.LIQUIDATION_IN, TransactionType.PARTIAL_PAYMENT, TransactionType.REPAYMENT].includes(t.type))
    // ✅ FIX: Guard amount
    .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

  const totalOut = todaysTransactions
    .filter(t => [TransactionType.LOAN_OUT, TransactionType.ADDITIONAL_LOAN, TransactionType.EXPENSE].includes(t.type))
    // ✅ FIX: Guard amount
    .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);
  
  const net = totalIn - totalOut;

  const SummaryCard = ({ title, amount, icon: Icon, colorClass }: any) => (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${colorClass} bg-opacity-10`}>
        <Icon className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} />
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{title}</p>
        <p className={`text-xl font-black ${colorClass.replace('bg-', 'text-')}`}>
          {amount.toLocaleString('vi-VN')} <span className="text-xs font-bold opacity-70">đ</span>
        </p>
      </div>
    </div>
  );

  const handleExportCSV = () => {
    if (todaysTransactions.length === 0) {
      alert("Không có giao dịch nào để xuất!");
      return;
    }

    const headers = ["Thời gian", "Loại hình", "Mã phiếu", "Nội dung", "Số tiền"];
    const rows = todaysTransactions.map(t => [
      t.date ? new Date(t.date).toLocaleTimeString('vi-VN') : '',
      t.type,
      t.ticketId || '',
      t.description,
      t.amount ?? 0
    ]);

    const csvContent = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bao_cao_ngay_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Báo cáo tài chính ngày</h2>
          <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mt-1">
            <Calendar className="w-4 h-4" /> 
            Hôm nay, {new Date().toLocaleDateString('vi-VN')}
          </p>
        </div>
        <button 
          onClick={handleExportCSV}
          className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-slate-200 hover:bg-slate-900 transition-all active:scale-95"
        >
          <Download className="w-4 h-4" /> Xuất Excel (CSV)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard title="Tổng thu vào" amount={totalIn} icon={TrendingUp} colorClass="bg-emerald-600" />
        <SummaryCard title="Tổng chi ra" amount={totalOut} icon={TrendingDown} colorClass="bg-rose-600" />
        <SummaryCard title="Thực nhận (Dòng tiền ròng)" amount={net} icon={Wallet} colorClass="bg-blue-600" />
      </div>

      <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-50 overflow-hidden flex flex-col min-h-[500px]">
        <div className="p-6 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <h3 className="font-black text-slate-800 flex items-center gap-2 text-sm uppercase tracking-wider">
            <FileText className="w-4 h-4 text-blue-500" /> 
            Chi tiết biến động số dư ({todaysTransactions.length})
          </h3>
        </div>
        
        <div className="overflow-y-auto flex-1">
          {todaysTransactions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-20">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-10 h-10 opacity-20" />
              </div>
              <p className="font-bold">Chưa có giao dịch nào phát sinh trong ngày</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/50 text-[10px] font-black uppercase text-slate-400 tracking-widest sticky top-0">
                <tr>
                  <th className="p-4">Thời gian</th>
                  <th className="p-4">Loại hình</th>
                  <th className="p-4">Nội dung giao dịch</th>
                  <th className="p-4 text-right">Số tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[...todaysTransactions]
                  // ✅ FIX: Guard date trong sort
                  .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime())
                  .map(t => {
                    const isOut = [TransactionType.LOAN_OUT, TransactionType.EXPENSE, TransactionType.ADDITIONAL_LOAN].includes(t.type);
                    return (
                      <tr key={t.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="p-4 text-slate-500 font-bold">
                          {/* ✅ FIX: Guard date trước new Date() */}
                          {t.date ? new Date(t.date).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) : '—'}
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase border ${
                            isOut ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                          }`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-slate-700">{t.description}</div>
                          {t.ticketId && <div className="text-[10px] text-slate-400 font-mono">#{t.ticketId}</div>}
                        </td>
                        <td className={`p-4 text-right font-mono font-black text-base ${isOut ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {/* ✅ FIX: Guard amount */}
                          {isOut ? '-' : '+'}{(t.amount ?? 0).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;