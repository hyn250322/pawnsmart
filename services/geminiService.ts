
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, TransactionType } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing in environment variables.");
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateDailyFinancialReport = async (
  date: string,
  transactions: Transaction[],
  stats: { totalIn: number; totalOut: number; net: number }
): Promise<string> => {
  try {
    const ai = getAiClient();
    
    // Format data for the prompt
    const txSummary = transactions.map(t => 
      `- [${new Date(t.date).toLocaleTimeString()}] ${t.type}: ${t.amount.toLocaleString('vi-VN')} VND (${t.description})`
    ).join('\n');

    const prompt = `
      Bạn là một trợ lý kế toán chuyên nghiệp cho một cửa hàng cầm đồ tại Việt Nam.
      Hãy phân tích dữ liệu giao dịch ngày hôm nay (${new Date(date).toLocaleDateString('vi-VN')}) và viết một báo cáo tổng kết ngắn gọn, súc tích.
      
      Dữ liệu tổng quan:
      - Tổng thu: ${stats.totalIn.toLocaleString('vi-VN')} VND
      - Tổng chi: ${stats.totalOut.toLocaleString('vi-VN')} VND
      - Dòng tiền ròng: ${stats.net.toLocaleString('vi-VN')} VND
      
      Chi tiết các giao dịch:
      ${txSummary}

      Yêu cầu:
      1. Nhận xét về tình hình dòng tiền hôm nay (Tích cực/Tiêu cực).
      2. Chỉ ra nguồn thu chính và khoản chi lớn nhất.
      3. Đưa ra cảnh báo hoặc lời khuyên nếu thấy bất thường (ví dụ: chi nhiều hơn thu, hoặc không có giao dịch lãi).
      4. Sử dụng ngôn ngữ tiếng Việt chuyên nghiệp, thân thiện.
      5. Định dạng văn bản dễ đọc.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return response.text || "Không thể tạo báo cáo lúc này.";
  } catch (error) {
    console.error("Lỗi khi gọi Gemini:", error);
    return "Đã xảy ra lỗi khi kết nối với trợ lý AI. Vui lòng kiểm tra API Key.";
  }
};
