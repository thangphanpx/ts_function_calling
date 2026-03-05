import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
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

    // Thông tin thời gian hiện tại
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentDate = now.toLocaleDateString('vi-VN', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    const currentPeriod = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    // Tháng trước và quý hiện tại
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    const prevPeriod = `${prevMonthYear}-${String(prevMonth).padStart(2, '0')}`;
    const currentQuarter = Math.ceil(currentMonth / 3);

    // NestJS API info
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
// CONVERT GEMINI SCHEMA → OPENAI SCHEMA (cho CLIProxyAPI)
// ============================================================
function convertTools(geminiFunctions: any[]): any[] {
    return geminiFunctions.map(fn => ({
        type: 'function',
        function: {
            name: fn.name,
            description: fn.description,
            parameters: {
                type: 'object',
                properties: Object.fromEntries(
                    Object.entries(fn.parameters.properties).map(([key, prop]: [string, any]) => [
                        key,
                        {
                            type: prop.type.toLowerCase(),
                            description: prop.description,
                            ...(prop.enum ? { enum: prop.enum } : {}),
                            ...(prop.items ? { items: { type: prop.items.type.toLowerCase() } } : {}),
                        },
                    ])
                ),
                required: fn.parameters.required || [],
            },
        },
    }));
}

// ============================================================
// ANALYTICS CHATBOT ENGINE — dùng CLIProxyAPI qua OpenAI SDK
// ============================================================
interface ConversationEntry {
    role: 'user' | 'assistant' | 'system' | 'tool';
    content: string;
    tool_call_id?: string;
    tool_calls?: any[];
    name?: string;
}

export class AnalyticsChatbot {
    private client: OpenAI;
    private conversationHistory: ConversationEntry[] = [];
    private maxHistoryMessages: number;
    private userId: string;
    private dbPath: string;

    constructor(userId: string = 'default') {
        this.userId = userId;
        this.dbPath = path.resolve(process.cwd(), 'conversations.json');
        this.maxHistoryMessages = parseInt(process.env.MAX_HISTORY_MESSAGES || '20');

        const baseURL = process.env.NINE_ROUTER_URL || 'http://127.0.0.1:8317/v1';
        const apiKey = process.env.NINE_ROUTER_KEY || 'my-local-key';

        if (process.env.DEBUG === 'true') {
            console.log(`[DEBUG] CLIProxy URL : ${baseURL}`);
            console.log(`[DEBUG] Model        : ${process.env.GEMINI_MODEL || 'gc/gemini-3-flash-preview'}`);
        }

        this.client = new OpenAI({ baseURL, apiKey });
        this.loadHistory();
    }

    // -------------------------------------------------------
    // LOAD / SAVE lịch sử hội thoại sang JSON cục bộ
    // -------------------------------------------------------
    private loadHistory(): void {
        try {
            if (fs.existsSync(this.dbPath)) {
                const data = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
                this.conversationHistory = data[this.userId] || [];
            }
        } catch {
            this.conversationHistory = [];
        }
    }

    private saveHistory(): void {
        try {
            const data = fs.existsSync(this.dbPath)
                ? JSON.parse(fs.readFileSync(this.dbPath, 'utf8'))
                : {};
            data[this.userId] = this.conversationHistory;
            fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2));
        } catch (e) {
            console.error('Failed to save history:', e);
        }
    }

    // -------------------------------------------------------
    // CHAT — vòng lặp multi-turn với function calling
    // -------------------------------------------------------
    async chat(userMessage: string): Promise<string> {
        this.conversationHistory.push({ role: 'user', content: userMessage });

        const messages: any[] = [
            { role: 'system', content: buildSystemPrompt() },
            ...this.conversationHistory,
        ];

        const model = process.env.GEMINI_MODEL || 'gc/gemini-3-flash-preview';
        const tools = convertTools(analyticsFunctions);
        let finalAnswer = '';

        while (true) {
            try {
                const response = await (this.client.chat.completions.create as any)({
                    model,
                    messages,
                    tools,
                    tool_choice: 'auto',
                    stream: false,
                });

                if (process.env.DEBUG === 'true') {
                    console.log('\n[DEBUG] CLIProxy Response:', JSON.stringify(response, null, 2));
                }

                if (!response?.choices?.length) {
                    throw new Error(`Proxy trả về response rỗng: ${JSON.stringify(response)}`);
                }

                const choice = response.choices[0];
                const message = choice.message;

                if (choice.finish_reason === 'tool_calls' && message.tool_calls?.length) {
                    messages.push(message);

                    for (const toolCall of message.tool_calls) {
                        const args = JSON.parse(toolCall.function.arguments);
                        const result = await this.executeFunction(toolCall.function.name, args);
                        messages.push({
                            role: 'tool',
                            tool_call_id: toolCall.id,
                            content: JSON.stringify(result),
                        });

                        if (process.env.DEBUG === 'true') {
                            console.log(`[DEBUG] Tool ${toolCall.function.name}:`, result);
                        }
                    }
                } else {
                    // finish_reason === 'stop' hoặc model tự kết thúc
                    finalAnswer = message.content || '';
                    this.conversationHistory.push({ role: 'assistant', content: finalAnswer });
                    break;
                }

            } catch (e: any) {
                // Tự động retry khi gặp 429 rate limit
                if (e?.status === 429) {
                    const resetSecs: number = e?.error?.reset_seconds ?? 5;
                    const waitMs = (resetSecs + 1) * 1000;
                    process.stdout.write(`\r⏳ Rate limit — đợi ${resetSecs + 1}s rồi thử lại...`);
                    await new Promise(r => setTimeout(r, waitMs));
                    process.stdout.write('\r' + ' '.repeat(50) + '\r');
                    continue; // thử lại vòng lặp
                }
                console.error('LLM Error:', e);
                return `❌ Lỗi kết nối CLIProxy: ${e.message}`;
            }
        }

        this.trimHistory();
        this.saveHistory();
        return finalAnswer;
    }

    // -------------------------------------------------------
    // EXECUTE FUNCTION
    // -------------------------------------------------------
    private async executeFunction(name: string, args: any): Promise<any> {
        try {
            switch (name) {
                case 'getSalesData': return await getSalesData(args);
                case 'getRevenueData': return await getRevenueData(args);
                case 'getGrowthMetrics': return await getGrowthMetrics(args);
                case 'getTopProducts': return await getTopProducts(args);
                case 'generateProductPlan': return await generateProductPlan(args);
                case 'compareProducts': return await compareProducts(args);
                default: throw new Error(`Function không tồn tại: ${name}`);
            }
        } catch (err: any) {
            return { error: `API Error: ${err.message}` };
        }
    }

    private trimHistory(): void {
        if (this.conversationHistory.length > this.maxHistoryMessages) {
            this.conversationHistory.splice(0, this.conversationHistory.length - this.maxHistoryMessages);
        }
    }

    reset(): void {
        this.conversationHistory = [];
        this.saveHistory();
        console.log('✅ Đã reset cuộc trò chuyện');
    }

    getHistory(): ChatMessage[] {
        return this.conversationHistory.map(m => ({
            role: m.role as any,
            parts: [{ text: m.content }],
        }));
    }

    getContextSummary(): string {
        const count = this.conversationHistory.length;
        const userMessages = this.conversationHistory.filter(m => m.role === 'user').length;
        return `[Context: ${userMessages} câu hỏi | ${count} tin nhắn | Tối đa ${this.maxHistoryMessages}]`;
    }
}
