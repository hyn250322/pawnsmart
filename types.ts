
export enum TicketStatus {
  ACTIVE = 'Đang cầm',
  REDEEMED = 'Đã chuộc',
  LIQUIDATED = 'Đã thanh lý', 
  SOLD = 'Đã bán', 
  OVERDUE = 'Quá hạn'
}

export enum TransactionType {
  LOAN_OUT = 'Cho vay', 
  ADDITIONAL_LOAN = 'Thế thêm', 
  INTEREST_IN = 'Thu lãi', 
  PRINCIPAL_IN = 'Thu gốc (Chuộc)', 
  PARTIAL_PAYMENT = 'Trả bớt gốc', 
  LIQUIDATION_IN = 'Thanh lý tài sản', 
  EXPENSE = 'Chi tiền/Cho mượn', 
  REPAYMENT = 'Hoàn tiền mượn',
  RECIRCULATION = 'Hồi vốn lưu động'
}

export enum ExpenseType {
  OPERATING = 'Vận hành (Điện/Nước/...)',
  PERSONAL = 'Cá nhân (Ăn sáng/Mượn...)'
}

export enum ExpenseStatus {
  COMPLETED = 'Đã chi',
  PENDING = 'Đang mượn',
  REPAID = 'Đã trả'
}

export interface User {
  id: string;
  email: string;
  shopName: string;
}

export interface Expense {
  id: string;
  amount: number;
  reason: string;
  date: string;
  type: ExpenseType;
  status: ExpenseStatus;
  repaymentDate?: string;
}

export interface ShopSettings {
  shopName: string;
  address: string;
  phone: string;
  taxId: string;
  logoUrl: string;
  darkMode: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  identityCard: string;
  avatar: string;
}

export interface PawnTicket {
  id: string;
  customerId: string;
  assetName: string;
  weight: string;
  quality: string;
  loanAmount: number;
  interestRate: number; 
  startDate: string; 
  endDate: string; 
  status: TicketStatus;
  notes?: string;
}

export interface Transaction {
  id: string;
  ticketId?: string;
  type: TransactionType;
  amount: number;
  date: string;
  description: string;
}
