
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('vi-VN').format(amount);
};

const DOC_SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const DOC_HANG = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

const docSo3ChuSo = (n: number, dayDu: boolean): string => {
  let str = '';
  const tram = Math.floor(n / 100);
  const chuc = Math.floor((n % 100) / 10);
  const donvi = n % 10;

  if (dayDu || tram > 0) {
    str += ' ' + DOC_SO[tram] + ' trăm';
    str += (chuc === 0 && donvi !== 0) ? ' linh' : '';
  }

  if (chuc === 0 && donvi === 0) {
    // Không làm gì
  } else if (chuc === 0 && donvi !== 0) {
    str += ' ' + DOC_SO[donvi];
  } else if (chuc === 1) {
    str += ' mười';
    if (donvi === 1) str += ' một';
    else if (donvi === 5) str += ' lăm';
    else if (donvi !== 0) str += ' ' + DOC_SO[donvi];
  } else {
    str += ' ' + DOC_SO[chuc] + ' mươi';
    if (donvi === 1) str += ' mốt';
    else if (donvi === 4) str += ' tư';
    else if (donvi === 5) str += ' lăm';
    else if (donvi !== 0) str += ' ' + DOC_SO[donvi];
  }
  return str;
};

export const readMoney = (number: number): string => {
  if (number === 0) return 'Không đồng';
  
  let str = '';
  let i = 0;
  let n = number;

  while (n > 0) {
    const group = n % 1000;
    if (group > 0) {
      const s = docSo3ChuSo(group, i > 0 && n > 999); // Đọc đầy đủ nếu không phải nhóm đầu tiên và còn nhóm phía trước
      str = s + ' ' + DOC_HANG[i] + str;
    }
    n = Math.floor(n / 1000);
    i++;
  }

  str = str.trim();
  // Viết hoa chữ cái đầu
  return str.charAt(0).toUpperCase() + str.slice(1) + ' đồng';
};
