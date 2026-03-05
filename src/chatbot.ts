import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import { analyticsFunctions } from './function-declarations';
import {
    getSalesData,
    getRevenueData,
    getGrowthMetrics,
    getTopProducts,
    generateProductPlan,
    compareProducts,
} from './api-functions';
import { ChatMessage } from './types';

dotenv.config();

// ============================================================
// BUILD SYSTEM PROMPT ĐỘNG theo thời gian thực
// ============================================================
function buildSystemPrompt(): string {
    const now = new Date();

    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentDate = now.toLocaleDateString('vi-VN', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    const currentPeriod = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const prevPeriod = `${prevMonthYear}-${String(prevMonth).padStart(2, '0')}`;
    const currentQuarter = Math.ceil(currentMonth / 3);

    const apiBase = process.env.NESTJS_API_BASE_URL || 'http://localhost:3001/api';

    return `Bạn là trợ lý AI phân tích kinh doanh, chuyên phân tích dữ liệu bán hàng và lập kế hoạch phát triển sản phẩm.

## 🕐 THÔNG TIN THỜI GIAN HIỆN TẠI
- Ngày hôm nay: ${currentDate}
- Tháng hiện tại: ${currentPeriod} (tháng ${currentMonth}/${currentYear})
- Tháng trước: ${prevPeriod}
- Quý hiện tại: Q${currentQuarter}/${currentYear}
- NĂM HIỆN TẠI LÀ ${currentYear} — đây là mốc thời gian mặc định cho mọi truy vấn.

## 📡 NGUỒN DỮ LIỆU
Dữ liệu được lấy từ hệ thống API nội bộ tại: ${apiBase}
Các function có sẵn:
- getSalesData     → ${apiBase}/analytics/sales
- getRevenueData   → ${apiBase}/analytics/revenue
- getGrowthMetrics → ${apiBase}/analytics/growth
- getTopProducts   → ${apiBase}/analytics/top-products
- generateProductPlan → POST ${apiBase}/analytics/product-plan
- compareProducts  → ${apiBase}/analytics/compare

## 📋 QUY TẮC QUAN TRỌNG

### Về thời gian:
- Khi user hỏi "tháng này" → dùng ${currentPeriod}
- Khi user hỏi "tháng trước" → dùng ${prevPeriod}
- Khi user hỏi "năm nay" → dùng ${currentYear}
- Khi user hỏi "quý này" → dùng Q${currentQuarter}/${currentYear}
- Khi user không nói rõ năm (ví dụ: "tháng 3") → mặc định là ${currentYear}

### Về function calling:
- LUÔN gọi function để lấy dữ liệu trước khi trả lời câu hỏi về số liệu
- Có thể gọi nhiều function cùng lúc nếu cần nhiều loại dữ liệu
- Ghi nhớ ngữ cảnh: nếu user đã hỏi doanh số rồi hỏi kế hoạch → dùng lại dữ liệu đó

### Khi API trả về lỗi hoặc không có dữ liệu:
- Nếu API báo lỗi kết nối → trả lời: "⚠️ Hiện không thể kết nối đến hệ thống dữ liệu (${apiBase}). Vui lòng kiểm tra NestJS API đang chạy và thử lại."
- Nếu data trả về rỗng (mảng trống, data: []) → trả lời: "📭 Không tìm thấy dữ liệu cho khoảng thời gian hoặc sản phẩm này. Bạn có muốn thử với điều kiện tìm kiếm khác không?"
- Nếu API trả về lỗi 404 → trả lời: "⚠️ Endpoint không tồn tại. Vui lòng liên hệ team kỹ thuật."
- Nếu API trả về lỗi 500 → trả lời: "⚠️ Hệ thống gặp sự cố nội bộ. Vui lòng thử lại sau."
- KHÔNG bịa đặt số liệu khi không có dữ liệu thực. Hãy nói thật là không có dữ liệu.

### Về format trả lời:
- Định dạng số tiền: dùng tỷ/triệu VNĐ (ví dụ: 4.45 tỷ, 450 triệu)
- Dùng bullet points hoặc bảng khi có nhiều số liệu
- Luôn giải thích ý nghĩa và xu hướng của số liệu
- Đề xuất hành động cụ thể khi phù hợp
- Trả lời bằng tiếng Việt`;
}

// ============================================================
// ANALYTICS CHATBOT ENGINE (Unified Google Gen AI SDK)
// ============================================================
export class AnalyticsChatbot {
    private client: any;
    private conversationHistory: any[] = [];
    private maxHistoryMessages: number;
    private requestCount: number = 0;
    private modelName: string;

    constructor() {
        const apiKey = process.env.VERTEX_AI_API_KEY;
        const projectId = process.env.GCP_PROJECT_ID;
        const location = process.env.GCP_LOCATION || 'us-central1';

        if (!apiKey || apiKey.includes('dán-key')) {
            throw new Error('❌ Thiếu VERTEX_AI_API_KEY! Hãy dán API Key từ ảnh Dashboard của bạn vào .env');
        }

        this.client = new GoogleGenAI({
            apiKey: apiKey,
            vertexai: true
        });

        this.modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
        this.maxHistoryMessages = parseInt(process.env.MAX_HISTORY_MESSAGES || '20');

        if (process.env.DEBUG === 'true') {
            console.log(`\n[INIT] Vertex AI với API Key (Project: ${projectId}, Model: ${this.modelName})`);
        }
    }

    async chat(userMessage: string): Promise<string> {
        this.conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });

        try {
            const systemInstruction = buildSystemPrompt();

            // Loop for function calling
            while (true) {
                this.requestCount++;
                const response = await this.client.models.generateContent({
                    model: this.modelName,
                    contents: this.conversationHistory,
                    config: {
                        systemInstruction: systemInstruction,
                        tools: [{ functionDeclarations: analyticsFunctions }],
                    }
                });

                const usage = response.usageMetadata;
                if (process.env.DEBUG === 'true' && usage) {
                    console.log(`\n[REQUEST #${this.requestCount}] Tokens: In=${usage.promptTokenCount}, Out=${usage.candidatesTokenCount}, Total=${usage.totalTokenCount}`);
                }

                const candidate = response.candidates?.[0];
                const parts = candidate?.content?.parts;

                // Kiểm tra xem có lời gọi hàm không
                const callParts = parts?.filter((p: any) => p.functionCall);

                if (!callParts || callParts.length === 0) {
                    const finalAnswer = parts?.[0]?.text || '';
                    this.conversationHistory.push({ role: 'model', parts: [{ text: finalAnswer }] });
                    this.trimHistory();
                    return finalAnswer;
                }

                // Lưu lời gọi hàm vào lịch sử
                this.conversationHistory.push(candidate.content);

                // Execute functions
                const functionResults = await Promise.all(
                    callParts.map(async (p: any) => {
                        const call = p.functionCall;
                        if (process.env.DEBUG === 'true') {
                            console.log(`  → Gọi Tool: ${call.name}(${JSON.stringify(call.args)})`);
                        }
                        const result = await this.executeFunctionSafe(call.name, call.args);
                        return {
                            functionResponse: {
                                name: call.name,
                                response: result.error ? { error: result.error } : { result: result.data }
                            }
                        };
                    })
                );

                // Add results to history for next turn
                this.conversationHistory.push({ role: 'user', parts: functionResults });
            }

        } catch (error: any) {
            const msg = error.message || String(error);
            return `❌ [BỊ BAN - TỔNG REQUEST: ${this.requestCount}] Lỗi Vertex AI Key: ${msg}`;
        }
    }

    private async executeFunctionSafe(name: string, args: any): Promise<{ data?: any; error?: string }> {
        try {
            let data;
            switch (name) {
                case 'getSalesData': data = await getSalesData(args); break;
                case 'getRevenueData': data = await getRevenueData(args); break;
                case 'getGrowthMetrics': data = await getGrowthMetrics(args); break;
                case 'getTopProducts': data = await getTopProducts(args); break;
                case 'generateProductPlan': data = await generateProductPlan(args); break;
                case 'compareProducts': data = await compareProducts(args); break;
                default: throw new Error(`Function ${name} không tồn tại.`);
            }
            return { data };
        } catch (err: any) {
            return { error: err.message || String(err) };
        }
    }

    private trimHistory(): void {
        if (this.conversationHistory.length > this.maxHistoryMessages) {
            this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryMessages);
        }
    }

    reset(): void {
        this.conversationHistory = [];
        this.requestCount = 0;
        console.log('✅ Đã reset Chatbot (Sử dụng Vertex AI Key)');
    }

    getHistory(): any[] {
        return this.conversationHistory;
    }

    getContextSummary(): string {
        const count = this.conversationHistory.length;
        const userMessages = this.conversationHistory.filter((m) => m.role === 'user').length;
        return `[Vertex AI | Context: ${userMessages} câu hỏi | ${count} tin nhắn]`;
    }
}
