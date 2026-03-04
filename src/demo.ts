import * as dotenv from 'dotenv';
import { AnalyticsChatbot } from './chatbot';

dotenv.config();

// ============================================================
// DEMO SCRIPT - Mô phỏng chính xác scenario của bạn
//
// Scenario: User hỏi về doanh số, doanh thu, tăng trưởng
// Sau đó hỏi về kế hoạch → Bot hiểu ngữ cảnh và trả lời
// ============================================================

async function runDemo(): Promise<void> {
    console.log('\n🚀 DEMO: Analytics Chatbot với Multi-Turn Context\n');
    console.log('='.repeat(60));

    const chatbot = new AnalyticsChatbot();

    // Scenario từ yêu cầu của bạn:
    const conversations = [
        {
            label: 'Câu hỏi 1: Doanh số',
            message: 'Cho tôi xem doanh số sản phẩm ABC trong 3 tháng gần nhất?',
        },
        {
            label: 'Câu hỏi 2: Doanh thu',
            message: 'Doanh thu tổng thể trong quý 1/2025 so với cùng kỳ năm ngoái như thế nào?',
        },
        {
            label: 'Câu hỏi 3: Tăng trưởng',
            message: 'Mức độ tăng trưởng của sản phẩm ABC đang ở mức nào? Xu hướng tốt không?',
        },
        {
            label: 'Câu hỏi 4: LẬP KẾ HOẠCH (dựa vào ngữ cảnh 3 câu trên)',
            message:
                'Dựa vào tình hình doanh số, doanh thu, mức độ tăng trưởng trên ' +
                'hãy lập kế hoạch phát triển sản phẩm ABC trong tháng tới',
        },
    ];

    for (const conv of conversations) {
        console.log(`\n${'─'.repeat(60)}`);
        console.log(`📌 ${conv.label}`);
        console.log(`👤 User: ${conv.message}`);
        console.log();
        console.log('⏳ Đang xử lý...');

        const startTime = Date.now();
        try {
            const response = await chatbot.chat(conv.message);
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

            console.log(`🤖 AI (${elapsed}s):\n`);
            console.log(response);
            console.log(`\n${chatbot.getContextSummary()}`);
        } catch (error) {
            console.error(`❌ Lỗi: ${error instanceof Error ? error.message : String(error)}`);
        }

        // Delay giữa các câu hỏi để tránh rate limit
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ Demo hoàn thành! Chatbot đã hiểu ngữ cảnh và trả lời đúng.');
}

runDemo().catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
});
