
/* 
   PAWNSMART - HỆ THỐNG QUẢN LÝ CẦM ĐỒ CHUYÊN NGHIỆP
   Script khởi tạo toàn bộ Database và Bảng
*/

-- 1. Tạo Database nếu chưa tồn tại
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'PawnSmart')
BEGIN
    CREATE DATABASE PawnSmart;
END
GO

USE PawnSmart;
GO

-- 2. Bảng Người dùng
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Users]') AND type in (N'U'))
BEGIN
    CREATE TABLE Users (
        Id NVARCHAR(50) PRIMARY KEY,
        Email NVARCHAR(255) UNIQUE NOT NULL,
        Password NVARCHAR(MAX) NOT NULL,
        ShopName NVARCHAR(255) NOT NULL,
        CreatedAt DATETIME2 DEFAULT GETDATE()
    );
END

-- 3. Bảng Khách hàng
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Customers]') AND type in (N'U'))
BEGIN
    CREATE TABLE Customers (
        Id NVARCHAR(50) PRIMARY KEY,
        UserId NVARCHAR(50) NOT NULL,
        Name NVARCHAR(255) NOT NULL,
        Phone NVARCHAR(20),
        IdentityCard NVARCHAR(50),
        Address NVARCHAR(MAX),
        Avatar NVARCHAR(MAX),
        CreatedAt DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_Customer_User FOREIGN KEY (UserId) REFERENCES Users(Id) ON DELETE CASCADE
    );
END

-- 4. Bảng Phiếu cầm đồ
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[PawnTickets]') AND type in (N'U'))
BEGIN
    CREATE TABLE PawnTickets (
        Id NVARCHAR(50) PRIMARY KEY,
        UserId NVARCHAR(50) NOT NULL,
        CustomerId NVARCHAR(50),
        AssetName NVARCHAR(255) NOT NULL,
        Weight NVARCHAR(50),
        Quality NVARCHAR(100),
        LoanAmount BIGINT NOT NULL,
        InterestRate FLOAT DEFAULT 3.0,
        StartDate DATETIME2 NOT NULL,
        EndDate DATETIME2,
        Status NVARCHAR(50) DEFAULT N'Đang cầm',
        Notes NVARCHAR(MAX),
        CONSTRAINT FK_Ticket_User FOREIGN KEY (UserId) REFERENCES Users(Id),
        CONSTRAINT FK_Ticket_Customer FOREIGN KEY (CustomerId) REFERENCES Customers(Id) ON DELETE SET NULL
    );
END

-- 5. Bảng Giao dịch
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Transactions]') AND type in (N'U'))
BEGIN
    CREATE TABLE Transactions (
        Id NVARCHAR(50) PRIMARY KEY,
        UserId NVARCHAR(50) NOT NULL,
        TicketId NVARCHAR(50),
        Type NVARCHAR(100) NOT NULL,
        Amount BIGINT NOT NULL,
        Date DATETIME2 NOT NULL,
        Description NVARCHAR(MAX),
        CONSTRAINT FK_Transaction_User FOREIGN KEY (UserId) REFERENCES Users(Id),
        CONSTRAINT FK_Transaction_Ticket FOREIGN KEY (TicketId) REFERENCES PawnTickets(Id) ON DELETE CASCADE
    );
END

-- 6. Bảng Chi phí/Phát sinh
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Expenses]') AND type in (N'U'))
BEGIN
    CREATE TABLE Expenses (
        Id NVARCHAR(50) PRIMARY KEY,
        UserId NVARCHAR(50) NOT NULL,
        Amount BIGINT NOT NULL,
        Reason NVARCHAR(MAX) NOT NULL,
        Date DATETIME2 NOT NULL,
        Type NVARCHAR(100),
        Status NVARCHAR(100),
        RepaymentDate DATETIME2,
        CONSTRAINT FK_Expense_User FOREIGN KEY (UserId) REFERENCES Users(Id) ON DELETE CASCADE
    );
END
GO

PRINT '--- DATABASE PAWNSMART ĐÃ SẴN SÀNG ---';
