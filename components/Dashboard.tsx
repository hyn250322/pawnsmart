import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Transaction, TransactionType, PawnTicket, TicketStatus, Expense, ExpenseStatus, ExpenseType } from '../types';
import { Wallet, Landmark, PiggyBank, Coffee, Calendar, FilePlus, TrendingUp, TrendingDown, Activity, Zap } from 'lucide-react';
import MoneyInput from './MoneyInput';

interface DashboardProps {
  transactions: Transaction[];
  tickets: PawnTicket[];
  expenses: Expense[];
  onAddTransaction: (transaction: Transaction) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ transactions, tickets, expenses, onAddTransaction }) => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showRecirculateConfirm, setShowRecirculateConfirm] = useState(false);
  const [initialCapital, setInitialCapital] = useState(() => {
    const saved = localStorage.getItem('pawn_initial_capital');
    return saved ? Number(saved) : 1000000000;
  });

  useEffect(() => {
    localStorage.setItem('pawn_initial_capital', String(initialCapital));
  }, [initialCapital]);

  const totals = useMemo(() => {
    const totalPrincipalCollectedRaw = transactions
      .filter(t => [
        TransactionType.PRINCIPAL_IN, 
        TransactionType.LIQUIDATION_IN, 
        TransactionType.PARTIAL_PAYMENT
      ].includes(t.type))
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    const totalInterestCollected = transactions
      .filter(t => t.type === TransactionType.INTEREST_IN)
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    const principalRecirculated = transactions
      .filter(t => t.type === TransactionType.RECIRCULATION)
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    const totalPrincipalCollected = totalPrincipalCollectedRaw - principalRecirculated;

    const otherIn = transactions
      .filter(t => t.type === TransactionType.REPAYMENT)
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    const allTimeOut = transactions
      .filter(t => [
        TransactionType.LOAN_OUT, 
        TransactionType.ADDITIONAL_LOAN, 
        TransactionType.EXPENSE
      ].includes(t.type))
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    const currentLoanedAmount = tickets
      .filter(t => t.status === TicketStatus.ACTIVE || t.status === TicketStatus.OVERDUE)
      .reduce((sum, t) => sum + (t.loanAmount ?? 0), 0);

    const currentPendingExpenses = expenses
      .filter(e => e.status === ExpenseStatus.PENDING)
      .reduce((sum, e) => sum + (e.amount ?? 0), 0);

    const totalOperatingExpenses = expenses
      .filter(e => e.type === ExpenseType.OPERATING)
      .reduce((sum, e) => sum + (e.amount ?? 0), 0);

    return {
      currentCash: initialCapital + otherIn + principalRecirculated - allTimeOut,
      totalPrincipalCollected,
      totalInterestCollected,
      currentLoanedAmount,
      currentPendingExpenses,
      totalOperatingExpenses
    };
  }, [transactions, tickets, expenses, initialCapital]);

  const dailyStats = useMemo(() => {
    // ✅ FIX: Guard t.date trước khi gọi .startsWith() — DB có thể trả về null
    const dailyTransactions = transactions.filter(t => (t.date ?? '').startsWith(selectedDate));
    
    const loanOut = dailyTransactions
      .filter(t => t.type === TransactionType.LOAN_OUT || t.type === TransactionType.ADDITIONAL_LOAN)
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);
      
    const interestIn = dailyTransactions
      .filter(t => t.type === TransactionType.INTEREST_IN)
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);
      
    const principalIn = dailyTransactions
      .filter(t => t.type === TransactionType.PRINCIPAL_IN || t.type === TransactionType.LIQUIDATION_IN || t.type === TransactionType.PARTIAL_PAYMENT)
      .reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    return {
      loanOut,
      interestIn,
      principalIn,
      netFlow: (interestIn + principalIn) - loanOut
    };
  }, [transactions, selectedDate]);

  const chartData = [
    { name: 'Tiền Cho Vay', amount: dailyStats.loanOut, color: '#3b82f6' },
    { name: 'Thu Gốc', amount: dailyStats.principalIn, color: '#10b981' },
    { name: 'Thu Lãi', amount: dailyStats.interestIn, color: '#f59e0b' },
  ];

  const handleRecirculate = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (totals.totalPrincipalCollected <= 0) return;
    setShowRecirculateConfirm(true);
  };

  const confirmRecirculate = () => {
    const tx: Transaction = {
      id: `RECIRC_${Date.now()}`,
      type: TransactionType.RECIRCULATION,
      amount: totals.totalPrincipalCollected,
      date: new Date().toISOString(),
      description: 'Hồi vốn lưu động từ tiền gốc đã thu'
    };
    onAddTransaction(tx);
    setShowRecirculateConfirm(false);
  };

  const StatBox = ({ title, value, icon: Icon, colorClass, subText, action }: any) => {
    const isCurrency = typeof value === 'string' && value.endsWith(' đ');
    const displayValue = isCurrency ? value.slice(0, -2) : value;
    const unit = isCurrency ? 'đ' : '';

    return (
      <div className="bg-white p-6 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 flex flex-col justify-between transition-all hover:scale-[1.02] min-h-[180px] hover:shadow-2xl">
        <div className="flex justify-between items-start">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest leading-tight pr-2">{title}</p>
          <div className={`p-3 rounded-2xl ${colorClass} bg-opacity-10 shrink-0 shadow-sm`}>
            <Icon className={`w-5 h-5 ${colorClass.replace('bg-', 'text-')}`} />
          </div>
        </div>
        
        <div className="mt-4">
          <div className="flex items-baseline gap-1 overflow-hidden">
            <h3 className="text-2xl xl:text-3xl font-black text-slate-800 tracking-tighter leading-none break-all" title={displayValue}>
              {displayValue}
            </h3>
            {unit && <span className="text-sm font-bold text-slate-400 shrink-0">{unit}</span>}
          </div>
          {subText && <p className="text-[10px] font-bold text-slate-400 mt-2 italic leading-tight line-clamp-1 opacity-80">{subText}</p>}
        </div>
        
        {action && (
          <div className="mt-4 pt-4 border-t border-slate-50">
            {action}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-10 animate-fadeIn">
      <section>
        <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200">
                <Landmark className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Quản Trị Vốn Lưu Động</h2>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 flex flex-col justify-between min-h-[180px] transition-all hover:shadow-2xl hover:shadow-blue-100/50">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-tight mb-1">Vốn Đầu Tư Ban Đầu</p>
                    <h4 className="text-[10px] font-bold text-blue-600/60 italic">Cấu hình vốn hệ thống</h4>
                  </div>
                  <div className="p-3 rounded-2xl bg-blue-50 shrink-0">
                    <Landmark className="w-5 h-5 text-blue-500" />
                  </div>
                </div>
                <div className="mt-4">
                  <MoneyInput value={initialCapital} onChange={setInitialCapital} className="dashboard-money-input-enhanced" />
                </div>
            </div>
            <StatBox title="Tiền Mặt Tại Quỹ" value={totals.currentCash.toLocaleString('vi-VN') + " đ"} icon={Wallet} colorClass="bg-blue-600" subText="Vốn lưu động còn lại" />
            <StatBox 
              title="Gốc Đã Thu Hồi" 
              value={totals.totalPrincipalCollected.toLocaleString('vi-VN') + " đ"} 
              icon={TrendingUp} 
              colorClass="bg-amber-500" 
              subText="Tiền gốc đã thu về" 
              action={
                totals.totalPrincipalCollected > 0 && (
                  <button 
                    onClick={handleRecirculate}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-black uppercase tracking-widest rounded-2xl transition-all active:scale-95 shadow-lg shadow-amber-200/50 flex items-center justify-center gap-2"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    Hồi vốn về quỹ
                  </button>
                )
              }
            />
            <StatBox title="Lãi Đã Thu Hồi" value={totals.totalInterestCollected.toLocaleString('vi-VN') + " đ"} icon={PiggyBank} colorClass="bg-emerald-500" subText="Lợi nhuận lãi đã thu" />
            <StatBox title="Vốn Đang Cho Vay" value={totals.currentLoanedAmount.toLocaleString('vi-VN') + " đ"} icon={Landmark} colorClass="bg-slate-700" subText="Tổng nợ gốc chưa thu hồi" />
            <StatBox title="Phát Sinh Chưa Trả" value={totals.currentPendingExpenses.toLocaleString('vi-VN') + " đ"} icon={Coffee} colorClass="bg-rose-600" subText="Các khoản mượn chưa thu hồi" />
            <StatBox title="Chi Phí Vận Hành" value={totals.totalOperatingExpenses.toLocaleString('vi-VN') + " đ"} icon={Zap} colorClass="bg-indigo-600" subText="Chi phí không hoàn trả" />
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500 rounded-xl text-white shadow-lg shadow-amber-200">
                    <Activity className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Hiệu Suất Ngày</h2>
            </div>
            <div className="flex items-center gap-3 bg-white border border-slate-100 px-4 py-2 rounded-2xl shadow-sm">
                <Calendar className="w-4 h-4 text-slate-400" />
                <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="outline-none font-bold text-sm text-slate-700 cursor-pointer bg-transparent" />
            </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatBox title="Tiền Cho Vay Mới" value={dailyStats.loanOut.toLocaleString('vi-VN') + " đ"} icon={FilePlus} colorClass="bg-blue-500" />
            <StatBox title="Lãi Thu Được" value={dailyStats.interestIn.toLocaleString('vi-VN') + " đ"} icon={TrendingUp} colorClass="bg-emerald-500" />
            <StatBox title="Gốc Thu Về" value={dailyStats.principalIn.toLocaleString('vi-VN') + " đ"} icon={Landmark} colorClass="bg-slate-500" />
            <StatBox 
              title="Dòng Tiền Ròng" 
              value={dailyStats.netFlow.toLocaleString('vi-VN') + " đ"} 
              icon={dailyStats.netFlow >= 0 ? TrendingUp : TrendingDown} 
              colorClass={dailyStats.netFlow >= 0 ? "bg-emerald-500" : "bg-rose-500"} 
            />
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-50 h-[450px]">
            <div className="flex justify-between items-center mb-10">
                <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest">Phân tích cơ cấu tài chính ngày</h3>
                <div className="hidden sm:flex items-center gap-4">
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div><span className="text-[10px] font-bold text-slate-400">CHO VAY</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div><span className="text-[10px] font-bold text-slate-400">THU GỐC</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div><span className="text-[10px] font-bold text-slate-400">THU LÃI</span></div>
                </div>
            </div>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 11, fontWeight: 800, fill: '#94a3b8'}} />
                    <YAxis hide />
                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', fontWeight: 'bold', fontSize: '12px' }} />
                    <Bar dataKey="amount" radius={[15, 15, 15, 15]} barSize={60}>
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
      </section>

      {showRecirculateConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6 z-[9999] animate-fadeIn">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm p-8 text-center relative overflow-hidden border border-slate-100">
            <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center text-amber-500 mx-auto mb-6 shadow-lg shadow-amber-100 transition-transform hover:scale-110">
              <TrendingUp className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Xác nhận Hồi vốn</h3>
            <p className="text-slate-500 text-sm font-medium mb-8 leading-relaxed">
              Bạn có chắc chắn muốn chuyển <span className="text-amber-600 font-bold">{totals.totalPrincipalCollected.toLocaleString('vi-VN')} đ</span> tiền gốc đã thu hồi về Tiền mặt tại quỹ để tiếp tục cho vay?
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => setShowRecirculateConfirm(false)} className="py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95">Hủy bỏ</button>
              <button onClick={confirmRecirculate} className="py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-amber-200 transition-all active:scale-95">Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;