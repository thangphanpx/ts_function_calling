import * as readline from 'readline';
import * as dotenv from 'dotenv';
import { AnalyticsChatbot } from './chatbot';

dotenv.config();

// ============================================================
// CLI INTERFACE - Giao diện dòng lệnh để chat với AI
// ============================================================

const COLORS = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    cyan: '\x1b[36m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    red: '\x1b[31m',
    gray: '\x1b[90m',
    bgBlue: '\x1b[44m',
    bgGreen: '\x1b[42m',
};

function colorize(text: string, ...codes: string[]): string {
    return codes.join('') + text + COLORS.reset;
}

function printBanner(): void {
    console.log('\n');
    console.log(colorize('╔══════════════════════════════════════════════════════╗', COLORS.cyan, COLORS.bright));
    console.log(colorize('║         ANALYTICS CHATBOT - Phân Tích Kinh Doanh        ║', COLORS.cyan, COLORS.bright));
    console.log(colorize('║     Powered by Gemini AI + NestJS Function Calling      ║', COLORS.cyan, COLORS.bright));
    console.log(colorize('╚══════════════════════════════════════════════════════╝', COLORS.cyan, COLORS.bright));
    console.log();
    console.log(colorize('📊 Tôi có thể giúp bạn:', COLORS.green, COLORS.bright));
    console.log(colorize('  • Phân tích doanh số, doanh thu theo thời gian', COLORS.green));
    console.log(colorize('  • Xem tốc độ tăng trưởng và xu hướng', COLORS.green));
    console.log(colorize('  • So sánh hiệu suất các sản phẩm', COLORS.green));
    console.log(colorize('  • Lập kế hoạch phát triển sản phẩm tháng tới', COLORS.green));
    console.log();
    console.log(colorize('💡 Câu hỏi mẫu:', COLORS.yellow));
    console.log(colorize('  "Doanh số sản phẩm ABC trong 3 tháng gần nhất?"', COLORS.yellow));
    console.log(colorize('  "Tình hình doanh thu tháng 3/2025 so với tháng trước?"', COLORS.yellow));
    console.log(colorize('  "Mức độ tăng trưởng của ABC như thế nào?"', COLORS.yellow));
    console.log(colorize('  "Lập kế hoạch phát triển ABC trong tháng tới"', COLORS.yellow));
    console.log();
    console.log(colorize('⌨️  Lệnh đặc biệt:', COLORS.gray));
    console.log(colorize('  /reset  - Bắt đầu cuộc hội thoại mới', COLORS.gray));
    console.log(colorize('  /history - Xem lịch sử trò chuyện', COLORS.gray));
    console.log(colorize('  /context - Xem thống kê context hiện tại', COLORS.gray));
    console.log(colorize('  /exit   - Thoát chương trình', COLORS.gray));
    console.log(colorize('─'.repeat(58), COLORS.cyan));
    console.log();
}

function printUserMessage(message: string): void {
    console.log();
    console.log(colorize('👤 Bạn: ', COLORS.blue, COLORS.bright) + message);
    console.log();
}

function printAIResponse(response: string, elapsedMs: number): void {
    console.log(colorize('🤖 AI: ', COLORS.green, COLORS.bright));
    console.log(colorize('─'.repeat(50), COLORS.gray));
    console.log(response);
    console.log(colorize('─'.repeat(50), COLORS.gray));
    console.log(colorize(`⏱️  ${(elapsedMs / 1000).toFixed(1)}s`, COLORS.gray));
    console.log();
}

function printThinking(): void {
    process.stdout.write(colorize('⏳ Đang phân tích và lấy dữ liệu...', COLORS.magenta));
}

function clearThinking(): void {
    process.stdout.write('\r' + ' '.repeat(50) + '\r');
}

async function main(): Promise<void> {
    printBanner();

    let chatbot: AnalyticsChatbot;
    try {
        chatbot = new AnalyticsChatbot();
        console.log(colorize('✅ Chatbot đã khởi động thành công!\n', COLORS.green));
    } catch (error) {
        console.error(colorize(`\n${error instanceof Error ? error.message : String(error)}\n`, COLORS.red));
        process.exit(1);
    }

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        prompt: colorize('> ', COLORS.cyan, COLORS.bright),
    });

    rl.prompt();

    rl.on('line', async (line: string) => {
        const input = line.trim();

        if (!input) {
            rl.prompt();
            return;
        }

        // Xử lý các lệnh đặc biệt
        if (input === '/exit' || input === '/quit') {
            console.log(colorize('\n👋 Tạm biệt! Cảm ơn bạn đã sử dụng Analytics Chatbot!\n', COLORS.cyan));
            rl.close();
            process.exit(0);
        }

        if (input === '/reset') {
            chatbot.reset();
            console.log(colorize('\n🔄 Đã bắt đầu cuộc hội thoại mới!\n', COLORS.yellow));
            rl.prompt();
            return;
        }

        if (input === '/history') {
            const history = chatbot.getHistory();
            if (history.length === 0) {
                console.log(colorize('\n📭 Chưa có lịch sử trò chuyện\n', COLORS.yellow));
            } else {
                console.log(colorize('\n📖 Lịch sử trò chuyện:\n', COLORS.yellow, COLORS.bright));
                history.forEach((msg: any, i: number) => {
                    const role = msg.role === 'user' ? colorize('👤 Bạn', COLORS.blue) : colorize('🤖 AI', COLORS.green);
                    const text = msg.parts?.[0]?.text || '';
                    const preview = text.length > 100 ? text.substring(0, 100) + '...' : text;
                    console.log(`${i + 1}. ${role}: ${preview}`);
                });
                console.log();
            }
            rl.prompt();
            return;
        }

        if (input === '/context') {
            console.log(colorize(`\n📊 ${chatbot.getContextSummary()}\n`, COLORS.magenta));
            rl.prompt();
            return;
        }

        // Xử lý tin nhắn thông thường
        printUserMessage(input);
        printThinking();

        const startTime = Date.now();
        try {
            const response = await chatbot.chat(input);
            clearThinking();
            printAIResponse(response, Date.now() - startTime);
        } catch (error) {
            clearThinking();
            console.error(colorize(`\n❌ Lỗi: ${error instanceof Error ? error.message : String(error)}\n`, COLORS.red));
        }

        rl.prompt();
    });

    rl.on('close', () => {
        process.exit(0);
    });
}

main().catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
});
