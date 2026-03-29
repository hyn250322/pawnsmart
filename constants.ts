
import { Customer, PawnTicket, Transaction, TicketStatus, TransactionType, Expense, ExpenseType, ExpenseStatus } from './types';

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'C001',
    name: 'Nguyễn Văn A',
    phone: '0901234567',
    address: '123 Lê Lợi, Q1, TP.HCM',
    identityCard: '079123456789',
    avatar: 'https://picsum.photos/100/100?random=1'
  },
  {
    id: 'C002',
    name: 'Trần Thị B',
    phone: '0909876543',
    address: '456 Nguyễn Huệ, Q1, TP.HCM',
    identityCard: '079987654321',
    avatar: 'https://picsum.photos/100/100?random=2'
  },
  {
    id: 'C003',
    name: 'Lê Văn C',
    phone: '0912345678',
    address: '789 Điện Biên Phủ, BT, TP.HCM',
    identityCard: '079111222333',
    avatar: 'https://picsum.photos/100/100?random=3'
  }
];

export const MOCK_TICKETS: PawnTicket[] = [
  {
    id: 'PT001',
    customerId: 'C001',
    assetName: 'iPhone 14 Pro Max',
    weight: '240g',
    quality: '98% (Trầy xước nhẹ)',
    loanAmount: 15000000,
    interestRate: 3,
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
    endDate: new Date(Date.now()).toISOString(), // Today
    status: TicketStatus.ACTIVE
  },
  {
    id: 'PT002',
    customerId: 'C002',
    assetName: 'Xe máy Honda Vision',
    weight: '96kg',
    quality: 'Đã qua sử dụng, máy êm',
    loanAmount: 20000000,
    interestRate: 2.5,
    startDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    status: TicketStatus.ACTIVE
  },
  {
    id: 'PT003',
    customerId: 'C003',
    assetName: 'Dây chuyền vàng 18K',
    weight: '5 chỉ',
    quality: 'Vàng 18K chuẩn',
    loanAmount: 12000000,
    interestRate: 3,
    startDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    status: TicketStatus.OVERDUE
  }
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'TR001',
    ticketId: 'PT001',
    type: TransactionType.LOAN_OUT,
    amount: 15000000,
    date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Cho vay tiền phiếu PT001'
  },
  {
    id: 'TR002',
    ticketId: 'PT002',
    type: TransactionType.LOAN_OUT,
    amount: 20000000,
    date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Cho vay tiền phiếu PT002'
  },
  {
    id: 'TR003',
    ticketId: 'PT001',
    type: TransactionType.INTEREST_IN,
    amount: 450000,
    date: new Date().toISOString(),
    description: 'Thu lãi tháng 1 phiếu PT001'
  },
  {
    id: 'TR004',
    ticketId: undefined,
    type: TransactionType.EXPENSE,
    amount: 500000,
    date: new Date().toISOString(),
    description: 'Tiền điện nước tháng này'
  }
];

export const MOCK_EXPENSES: Expense[] = [
    {
        id: 'EX001',
        amount: 500000,
        reason: 'Tiền điện nước tháng này',
        date: new Date().toISOString(),
        type: ExpenseType.OPERATING,
        status: ExpenseStatus.COMPLETED
    },
    {
        id: 'EX002',
        amount: 50000,
        reason: 'Mượn tiền ăn sáng',
        date: new Date().toISOString(),
        type: ExpenseType.PERSONAL,
        status: ExpenseStatus.PENDING
    }
];
