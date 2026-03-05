import {
    VertexAI,
    GenerativeModel,
    ChatSession,
    FunctionCallingMode,
} from '@google-cloud/vertexai';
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
// ANALYTICS CHATBOT ENGINE (Vertex AI Version)
// ============================================================
export class AnalyticsChatbot {
    private vertexAI: VertexAI;
    private model: GenerativeModel;
    private chatSession: ChatSession;
    private conversationHistory: ChatMessage[] = [];
    private maxHistoryMessages: number;
    private requestCount: number = 0;

    constructor() {
        const projectId = process.env.GCP_PROJECT_ID;
        const location = process.env.GCP_LOCATION || 'us-central1';

        if (!projectId || projectId === 'your-project-id-here') {
            throw new Error(
                '❌ Thiếu GCP_PROJECT_ID! Hãy điền Project ID vào .env'
            );
        }

        this.maxHistoryMessages = parseInt(process.env.MAX_HISTORY_MESSAGES || '20');
        this.vertexAI = new VertexAI({ project: projectId, location: location });

        const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
        const systemPrompt = buildSystemPrompt();

        if (process.env.DEBUG === 'true') {
            console.log('\n[DEBUG] Vertex AI System Prompt:\n', systemPrompt, '\n');
        }

        this.model = this.vertexAI.getGenerativeModel({
            model: modelName,
            systemInstruction: {
                role: 'system',
                parts: [{ text: systemPrompt }]
            },
            tools: [{ functionDeclarations: analyticsFunctions as any }],
            toolConfig: { functionCallingConfig: { mode: FunctionCallingMode.AUTO } },
        });

        this.chatSession = this.model.startChat({ history: [] });
    }

    async chat(userMessage: string): Promise<string> {
        this.conversationHistory.push({
            role: 'user',
            parts: [{ text: userMessage }],
        });

        try {
            this.requestCount++;
            if (process.env.DEBUG === 'true') {
                const { totalTokens } = await this.model.countTokens({ contents: [{ role: 'user', parts: [{ text: userMessage }] }] });
                console.log(`\n[REQUEST #${this.requestCount}] Gửi tin nhắn đến Vertex AI... (Input Tokens: ${totalTokens})`);
            }

            let result = await this.chatSession.sendMessage(userMessage);
            let response = result.response;

            if (process.env.DEBUG === 'true' && response.usageMetadata) {
                const meta = response.usageMetadata;
                console.log(`[USAGE] Tokens: Prompt=${meta.promptTokenCount}, Candidates=${meta.candidatesTokenCount}, Total=${meta.totalTokenCount}`);
            }

            // Vòng lặp xử lý function calling
            while (response.candidates?.[0]?.content?.parts?.some(p => p.functionCall)) {
                const parts = response.candidates[0].content.parts;
                const functionCalls = parts.filter(p => p.functionCall).map(p => p.functionCall!);

                if (process.env.DEBUG === 'true') {
                    console.log(`\n[DEBUG] Vertex AI gọi ${functionCalls.length} function(s):`);
                    functionCalls.forEach((fc) =>
                        console.log(`  → ${fc.name}(${JSON.stringify(fc.args)})`)
                    );
                }

                const callResults = await Promise.all(
                    functionCalls.map(async (fc) => {
                        const { data, error } = await this.executeFunctionSafe(
                            fc.name,
                            fc.args as Record<string, unknown>
                        );
                        return { name: fc.name, data, error };
                    })
                );

                if (process.env.DEBUG === 'true') {
                    callResults.forEach((r) => {
                        if (r.error) console.log(`  ✗ ${r.name}: ${r.error}`);
                        else console.log(`  ✓ ${r.name}: OK`);
                    });
                }

                const functionResponseParts = callResults.map((r) => ({
                    functionResponse: {
                        name: r.name,
                        response: r.error
                            ? { error: r.error }
                            : { result: r.data },
                    },
                }));

                this.requestCount++;
                if (process.env.DEBUG === 'true') {
                    const { totalTokens } = await this.model.countTokens({ contents: [{ role: 'user', parts: functionResponseParts as any }] });
                    console.log(`\n[REQUEST #${this.requestCount}] Gửi kết quả function calling đến Vertex AI... (Input Tokens: ${totalTokens})`);
                }

                result = await this.chatSession.sendMessage(functionResponseParts as any);
                response = result.response;

                if (process.env.DEBUG === 'true' && response.usageMetadata) {
                    const meta = response.usageMetadata;
                    console.log(`[USAGE] Tokens: Prompt=${meta.promptTokenCount}, Candidates=${meta.candidatesTokenCount}, Total=${meta.totalTokenCount}`);
                }
            }

            const finalAnswer = response.candidates?.[0]?.content?.parts?.[0]?.text || '';

            this.conversationHistory.push({
                role: 'model',
                parts: [{ text: finalAnswer }],
            });

            this.trimHistory();
            return finalAnswer;

        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error);
            throw new Error(`[BỊ BAN - TỔNG REQUEST: ${this.requestCount}] Lỗi Vertex AI API: ${msg}`);
        }
    }

    private async executeFunctionSafe(
        name: string,
        args: Record<string, unknown>
    ): Promise<{ data?: unknown; error?: string }> {
        try {
            const data = await this.executeFunction(name, args);
            return { data };
        } catch (err: unknown) {
            const raw = err instanceof Error ? err.message : String(err);
            let errorMsg: string;
            if (raw.includes('ECONNREFUSED') || raw.includes('ENOTFOUND') || raw.includes('timeout')) {
                errorMsg = `KHÔNG_THỂ_KẾT_NỐI_API: NestJS API tại ${process.env.NESTJS_API_BASE_URL} không phản hồi.`;
            } else if (raw.includes('404')) {
                errorMsg = `LỖI_404: Endpoint không tồn tại trên NestJS API.`;
            } else if (raw.includes('500') || raw.includes('Internal')) {
                errorMsg = `LỖI_500: NestJS API gặp lỗi nội bộ.`;
            } else {
                errorMsg = `LỖI_API: ${raw}`;
            }
            return { error: errorMsg };
        }
    }

    private async executeFunction(
        name: string,
        args: Record<string, unknown>
    ): Promise<unknown> {
        switch (name) {
            case 'getSalesData':
                return getSalesData(args as any);
            case 'getRevenueData':
                return getRevenueData(args as any);
            case 'getGrowthMetrics':
                return getGrowthMetrics(args as any);
            case 'getTopProducts':
                return getTopProducts(args as any);
            case 'generateProductPlan':
                return generateProductPlan(args as any);
            case 'compareProducts':
                return compareProducts(args as any);
            default:
                throw new Error(`Function không tồn tại: ${name}`);
        }
    }

    private trimHistory(): void {
        if (this.conversationHistory.length > this.maxHistoryMessages) {
            const excess = this.conversationHistory.length - this.maxHistoryMessages;
            this.conversationHistory.splice(0, excess);
        }
    }

    reset(): void {
        this.conversationHistory = [];
        this.chatSession = this.model.startChat({ history: [] });
        console.log('✅ Đã reset cuộc trò chuyện (Vertex AI)');
    }

    getHistory(): ChatMessage[] {
        return this.conversationHistory;
    }

    getContextSummary(): string {
        const count = this.conversationHistory.length;
        const userMessages = this.conversationHistory.filter((m) => m.role === 'user').length;
        return `[Vertex AI | Context: ${userMessages} câu hỏi | ${count} tin nhắn]`;
    }
}
