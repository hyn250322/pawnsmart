
-- Hướng dẫn: Sử dụng file này để khởi tạo cơ sở dữ liệu SQLite
-- Bảng khách hàng
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    identity_card TEXT,
    address TEXT,
    avatar TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bảng phiếu cầm đồ (Hợp đồng cho vay)
CREATE TABLE IF NOT EXISTS pawn_tickets (
    id TEXT PRIMARY KEY,
    customer_id TEXT,
    asset_name TEXT NOT NULL,
    weight TEXT, -- Khối lượng
    quality TEXT, -- Chất lượng
    loan_amount INTEGER NOT NULL, -- Số tiền cho vay
    interest_rate REAL DEFAULT 3.0, -- Lãi suất %/tháng
    start_date TEXT NOT NULL,
    end_date TEXT,
    status TEXT DEFAULT 'Đang cầm', -- 'Đang cầm', 'Đã chuộc', 'Quá hạn', 'Đã thanh lý'
    notes TEXT,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- Bảng giao dịch dòng tiền (Thu/Chi)
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    ticket_id TEXT,
    type TEXT NOT NULL, -- 'Cho vay', 'Thu lãi', 'Thu gốc', 'Thế thêm', 'Chi phí'
    amount INTEGER NOT NULL,
    date TEXT NOT NULL,
    description TEXT,
    FOREIGN KEY (ticket_id) REFERENCES pawn_tickets(id)
);

-- Bảng chi phí phát sinh nội bộ
CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    amount INTEGER NOT NULL,
    reason TEXT NOT NULL,
    date TEXT NOT NULL,
    type TEXT, -- 'Vận hành', 'Cá nhân'
    status TEXT, -- 'Đã chi', 'Đang mượn', 'Đã trả'
    repayment_date TEXT
);

-- Bảng cài đặt hệ thống
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
);

-- Dữ liệu cài đặt mặc định
INSERT OR IGNORE INTO settings (key, value) VALUES ('shop_name', 'PawnSmart');
INSERT OR IGNORE INTO settings (key, value) VALUES ('interest_rate_default', '3.0');
