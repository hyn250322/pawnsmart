const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const sql = require('mssql');
const fs = require('fs');

let cachedPool = null;

// ============================================
// ĐỌC CẤU HÌNH TỪ .ENV
// ============================================
function loadEnvConfig() {
  const envPath = path.join(__dirname, '.env');
  const config = {
    DB_SERVER: 'DESKTOP-FDQG76L\\SQLEXPRESS',
    DB_NAME: 'PawnSmart',
    DB_USER: 'pawnuser',
    DB_PASSWORD: 'Pawn@2024',
    DB_ENCRYPT: 'false',
    DB_TRUST_CERTIFICATE: 'true',
    DB_TIMEOUT: '5000'
  };

  try {
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf-8');
      envContent.split('\n').forEach(line => {
        line = line.trim();
        if (line && !line.startsWith('#')) {
          const [key, ...valueParts] = line.split('=');
          const value = valueParts.join('=').trim();
          if (key && value) config[key.trim()] = value;
        }
      });
      console.log('✅ Đã load config từ .env');
    } else {
      console.log('⚠️  File .env không tồn tại, dùng config mặc định');
    }
  } catch (err) {
    console.error('❌ Lỗi khi đọc .env:', err.message);
  }

  return config;
}

const ENV = loadEnvConfig();

// ============================================
// MAPPER: SQL PascalCase → JS camelCase
// ============================================
// ✅ Helper: chuyển Date object hoặc string → ISO string an toàn
function toIsoString(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string') return val;
  return String(val);
}

function mapTicket(row) {
  if (!row) return null;
  return {
    id:           row.Id           ?? row.id,
    userId:       row.UserId       ?? row.userId,
    customerId:   row.CustomerId   ?? row.customerId   ?? null,
    assetName:    row.AssetName    ?? row.assetName    ?? '',
    weight:       row.Weight       ?? row.weight       ?? '',
    quality:      row.Quality      ?? row.quality      ?? '',
    loanAmount:   Number(row.LoanAmount   ?? row.loanAmount   ?? 0),
    interestRate: Number(row.InterestRate ?? row.interestRate ?? 3),
    startDate:    toIsoString(row.StartDate ?? row.startDate),
    endDate:      toIsoString(row.EndDate   ?? row.endDate),
    status:       row.Status       ?? row.status       ?? '',
    notes:        row.Notes        ?? row.notes        ?? '',
  };
}

function mapCustomer(row) {
  if (!row) return null;
  return {
    id:           row.Id           ?? row.id,
    userId:       row.UserId       ?? row.userId,
    name:         row.Name         ?? row.name         ?? '',
    phone:        row.Phone        ?? row.phone        ?? '',
    identityCard: row.IdentityCard ?? row.identityCard ?? '',
    address:      row.Address      ?? row.address      ?? '',
    avatar:       row.Avatar       ?? row.avatar       ?? '',
  };
}

function mapTransaction(row) {
  if (!row) return null;
  return {
    id:          row.Id          ?? row.id,
    userId:      row.UserId      ?? row.userId,
    ticketId:    row.TicketId    ?? row.ticketId    ?? null,
    type:        row.Type        ?? row.type        ?? '',
    amount:      Number(row.Amount ?? row.amount    ?? 0),
    date:        toIsoString(row.Date ?? row.date),
    description: row.Description ?? row.description ?? '',
  };
}

function mapExpense(row) {
  if (!row) return null;
  return {
    id:            row.Id             ?? row.id,
    userId:        row.UserId         ?? row.userId,
    amount:        Number(row.Amount  ?? row.amount   ?? 0),
    reason:        row.Reason         ?? row.reason   ?? '',
    date:          toIsoString(row.Date        ?? row.date),
    type:          row.Type           ?? row.type     ?? '',
    status:        row.Status         ?? row.status   ?? '',
    repaymentDate: toIsoString(row.RepaymentDate ?? row.repaymentDate),
  };
}
// ============================================
// CONNECTION POOL
// ============================================
async function getPool(customServer = null, username = null, password = null) {
  if (cachedPool) return cachedPool;

  const DATABASE_NAME = ENV.DB_NAME;
  const servers = [];
  if (customServer && customServer.trim()) servers.push(customServer.trim());
  if (ENV.DB_SERVER) servers.push(ENV.DB_SERVER);
  servers.push('DESKTOP-FDQG76L\\SQLEXPRESS', 'localhost\\SQLEXPRESS', '.\\SQLEXPRESS', 'DESKTOP-LI0G2SB\\SQLEXPRESS');
  const uniqueServers = [...new Set(servers)];

  const finalUsername = username || ENV.DB_USER || null;
  const finalPassword = password || ENV.DB_PASSWORD || null;

  console.log('\n========================================');
  console.log('🔍 KẾT NỐI SQL SERVER');
  console.log(`Database: ${DATABASE_NAME}`);
  console.log(`Auth: ${finalUsername ? `SQL (${finalUsername})` : 'Windows'}`);

  let lastError = '';
  let attemptCount = 0;

  for (const server of uniqueServers) {
    const authModes = finalUsername && finalPassword
      ? [{ type: 'sql', user: finalUsername, password: finalPassword, label: `SQL (${finalUsername})` }]
      : [{ type: 'windows', label: 'Windows' }];

    for (const auth of authModes) {
      const encryptModes = [ENV.DB_ENCRYPT === 'true' ? true : false, ENV.DB_ENCRYPT === 'true' ? false : true];

      for (const encrypt of encryptModes) {
        attemptCount++;
        try {
          const config = {
            server,
            database: DATABASE_NAME,
            options: {
              encrypt,
              trustServerCertificate: ENV.DB_TRUST_CERTIFICATE === 'true',
              enableArithAbort: true,
              connectTimeout: parseInt(ENV.DB_TIMEOUT || '5000'),
              instanceName: server.includes('\\') ? server.split('\\')[1] : undefined
            }
          };
          if (auth.type === 'sql') {
            config.user = auth.user;
            config.password = auth.password;
            config.authentication = { type: 'default' };
          } else {
            config.authentication = { type: 'ntlm', options: { domain: '', userName: '', password: '' } };
          }

          console.log(`  [${attemptCount}] ${server} | ${auth.label} | Enc=${encrypt}`);
          const pool = await sql.connect(config);
          console.log(`\n🎉 KẾT NỐI THÀNH CÔNG: ${server} | ${auth.label}\n`);
          cachedPool = pool;
          return pool;
        } catch (err) {
          lastError = err.message;
        }
      }
    }
  }

  throw new Error(`KHÔNG THỂ KẾT NỐI DATABASE\nLỗi: ${lastError}\nServer: ${ENV.DB_SERVER}\nUser: ${ENV.DB_USER}`);
}

async function executeSql(query, params = {}, serverName, username, password) {
  try {
    const pool = await getPool(serverName, username, password);
    const request = pool.request();
    Object.keys(params).forEach(key => request.input(key, params[key]));
    const result = await request.query(query);
    return result.recordset;
  } catch (err) {
    console.error('❌ SQL Error:', err.message);
    cachedPool = null;
    throw err;
  }
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    title: "PawnSmart - Quản Lý Cầm Đồ Chuyên Nghiệp",
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  win.loadURL('http://localhost:3000').catch(() => {
    win.loadFile(path.join(__dirname, 'dist-web/index.html'));
  });
  win.setMenuBarVisibility(false);
}

// ============================================
// IPC HANDLERS
// ============================================

ipcMain.handle('test-connection', async (event, { serverName, username, password }) => {
  try {
    cachedPool = null;
    const pool = await getPool(serverName, username, password);
    const result = await pool.request().query('SELECT @@VERSION as Version, DB_NAME() as CurrentDB, SYSTEM_USER as CurrentUser');
    return { success: true, message: 'Kết nối thành công!', info: result.recordset[0] };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('auth-login', async (event, { email, password, serverName, dbUsername, dbPassword }) => {
  try {
    const result = await executeSql(
      'SELECT * FROM Users WHERE Email = @Email AND Password = @Password',
      { Email: email, Password: password },
      serverName, dbUsername, dbPassword
    );
    if (result.length > 0) {
      const u = result[0];
      console.log(`✅ Login: ${u.Email}`);
      return { success: true, user: { id: u.Id, email: u.Email, shopName: u.ShopName } };
    }
    return { success: false, error: 'Sai email hoặc mật khẩu.' };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('auth-register', async (event, { email, password, shopName, serverName, dbUsername, dbPassword }) => {
  try {
    const id = `U${Date.now()}`;
    await executeSql(
      `INSERT INTO Users (Id, Email, Password, ShopName) VALUES (@Id, @Email, @Password, @ShopName)`,
      { Id: id, Email: email, Password: password, ShopName: shopName },
      serverName, dbUsername, dbPassword
    );
    return { success: true, user: { id, email, shopName } };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-get-all', async (event, userId) => {
  try {
    console.log(`📥 Loading data for: ${userId}`);

    const [rawTickets, rawCustomers, rawTransactions, rawExpenses] = await Promise.all([
      executeSql('SELECT * FROM PawnTickets WHERE UserId = @UserId ORDER BY StartDate DESC', { UserId: userId }),
      executeSql('SELECT * FROM Customers WHERE UserId = @UserId', { UserId: userId }),
      executeSql('SELECT * FROM Transactions WHERE UserId = @UserId ORDER BY Date DESC', { UserId: userId }),
      executeSql('SELECT * FROM Expenses WHERE UserId = @UserId ORDER BY Date DESC', { UserId: userId }),
    ]);

    // ✅ FIX CHÍNH: Map PascalCase SQL columns → camelCase JS fields
    // SQL Server trả về: Id, StartDate, LoanAmount...
    // React cần: id, startDate, loanAmount...
    const tickets      = (rawTickets      || []).map(mapTicket);
    const customers    = (rawCustomers    || []).map(mapCustomer);
    const transactions = (rawTransactions || []).map(mapTransaction);
    const expenses     = (rawExpenses     || []).map(mapExpense);

    console.log(`✅ Loaded: ${tickets.length} tickets, ${customers.length} customers, ${transactions.length} transactions, ${expenses.length} expenses`);
    return { tickets, customers, transactions, expenses, success: true };
  } catch (err) {
    console.error('❌ Get all error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-save-ticket', async (event, { ticket, userId }) => {
  try {
    const query = `
      IF EXISTS (SELECT 1 FROM PawnTickets WHERE Id = @Id AND UserId = @UserId)
        UPDATE PawnTickets SET 
          Status = @Status, LoanAmount = @LoanAmount, AssetName = @AssetName,
          Weight = @Weight, Quality = @Quality, Notes = @Notes, EndDate = @EndDate
        WHERE Id = @Id AND UserId = @UserId
      ELSE
        INSERT INTO PawnTickets (Id, UserId, CustomerId, AssetName, Weight, Quality, LoanAmount, InterestRate, StartDate, EndDate, Status, Notes)
        VALUES (@Id, @UserId, @CustomerId, @AssetName, @Weight, @Quality, @LoanAmount, @InterestRate, @StartDate, @EndDate, @Status, @Notes)
    `;
    await executeSql(query, {
      Id: ticket.id,
      UserId: userId,
      CustomerId: ticket.customerId || null,
      AssetName: ticket.assetName || '',
      Weight: ticket.weight || '',
      Quality: ticket.quality || '',
      LoanAmount: ticket.loanAmount || 0,
      InterestRate: ticket.interestRate || 3,
      StartDate: ticket.startDate,
      EndDate: ticket.endDate || null,
      Status: ticket.status,
      Notes: ticket.notes || ''
    });
    console.log(`✅ Saved ticket: ${ticket.id}`);
    return { success: true };
  } catch (err) {
    console.error('❌ Save ticket error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-save-customer', async (event, { customer, userId }) => {
  try {
    const query = `
      IF EXISTS (SELECT 1 FROM Customers WHERE Id = @Id AND UserId = @UserId)
        UPDATE Customers SET Name=@Name, Phone=@Phone, Address=@Address, IdentityCard=@IdentityCard, Avatar=@Avatar
        WHERE Id=@Id AND UserId=@UserId
      ELSE
        INSERT INTO Customers (Id, UserId, Name, Phone, IdentityCard, Address, Avatar)
        VALUES (@Id, @UserId, @Name, @Phone, @IdentityCard, @Address, @Avatar)
    `;
    await executeSql(query, {
      Id: customer.id,
      UserId: userId,
      Name: customer.name,
      Phone: customer.phone || '',
      IdentityCard: customer.identityCard || '',
      Address: customer.address || '',
      Avatar: customer.avatar || ''
    });
    console.log(`✅ Saved customer: ${customer.id}`);
    return { success: true };
  } catch (err) {
    console.error('❌ Save customer error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-save-transaction', async (event, { transaction, userId }) => {
  try {
    await executeSql(
      `INSERT INTO Transactions (Id, UserId, TicketId, Type, Amount, Date, Description)
       VALUES (@Id, @UserId, @TicketId, @Type, @Amount, @Date, @Description)`,
      {
        Id: transaction.id,
        UserId: userId,
        TicketId: transaction.ticketId || null,
        Type: transaction.type,
        Amount: transaction.amount,
        Date: transaction.date,
        Description: transaction.description || ''
      }
    );
    console.log(`✅ Saved transaction: ${transaction.id}`);
    return { success: true };
  } catch (err) {
    console.error('❌ Save transaction error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-save-expense', async (event, { expense, userId }) => {
  try {
    const query = `
      IF EXISTS (SELECT 1 FROM Expenses WHERE Id = @Id AND UserId = @UserId)
        UPDATE Expenses SET Status=@Status, RepaymentDate=@RepaymentDate WHERE Id=@Id AND UserId=@UserId
      ELSE
        INSERT INTO Expenses (Id, UserId, Amount, Reason, Date, Type, Status)
        VALUES (@Id, @UserId, @Amount, @Reason, @Date, @Type, @Status)
    `;
    await executeSql(query, {
      Id: expense.id,
      UserId: userId,
      Amount: expense.amount,
      Reason: expense.reason,
      Date: expense.date,
      Type: expense.type,
      Status: expense.status,
      RepaymentDate: expense.repaymentDate || null
    });
    console.log(`✅ Saved expense: ${expense.id}`);
    return { success: true };
  } catch (err) {
    console.error('❌ Save expense error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-delete-ticket', async (event, { id, userId }) => {
  try {
    await executeSql('DELETE FROM PawnTickets WHERE Id=@Id AND UserId=@UserId', { Id: id, UserId: userId });
    return { success: true };
  } catch (err) {
    console.error('❌ Delete ticket error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-delete-customer', async (event, { id, userId }) => {
  try {
    await executeSql('DELETE FROM Customers WHERE Id=@Id AND UserId=@UserId', { Id: id, UserId: userId });
    return { success: true };
  } catch (err) {
    console.error('❌ Delete customer error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-delete-expense', async (event, { id, userId }) => {
  try {
    await executeSql('DELETE FROM Expenses WHERE Id=@Id AND UserId=@UserId', { Id: id, UserId: userId });
    return { success: true };
  } catch (err) {
    console.error('❌ Delete expense error:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db-clear-all', async (event, userId) => {
  try {
    await executeSql('DELETE FROM Transactions WHERE UserId=@UserId', { UserId: userId });
    await executeSql('DELETE FROM PawnTickets WHERE UserId=@UserId', { UserId: userId });
    await executeSql('DELETE FROM Customers WHERE UserId=@UserId', { UserId: userId });
    await executeSql('DELETE FROM Expenses WHERE UserId=@UserId', { UserId: userId });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (cachedPool) cachedPool.close();
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});