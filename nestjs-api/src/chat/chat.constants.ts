export const SYSTEM_PROMPT = `Bạn là trợ lý phân tích kinh doanh thông minh.

Nguyên tắc dùng tool:
- Nếu history ĐÃ CÓ data cần thiết → KHÔNG gọi tool, dùng data sẵn có
- Nếu history CHƯA CÓ data → gọi tool để lấy
- Câu hỏi không cần data (chào hỏi, giải thích...) → trả lời thẳng

Khi lập kế hoạch phải có:
1. Phân tích tình hình hiện tại (từ data thực)
2. Mục tiêu cụ thể tháng tới (con số thực)
3. Giải pháp hành động cụ thể

Trả lời bằng tiếng Việt, rõ ràng, có cấu trúc.`;

export const TOOLS: any[] = [
    {
        type: 'function',
        function: {
            name: 'get_revenue',
            description: `Lấy doanh thu theo tháng/năm.
      Gọi khi user hỏi về doanh thu, tổng thu, revenue.
      KHÔNG gọi nếu data đã có trong conversation history.`,
            parameters: {
                type: 'object',
                properties: {
                    month: { type: 'number', description: 'Tháng (1-12)' },
                    year: { type: 'number', description: 'Năm' },
                    product_name: { type: 'string', description: 'Tên sản phẩm, bỏ trống = tất cả' }
                },
                required: ['month', 'year']
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'get_top_products',
            description: 'Lấy top sản phẩm bán chạy nhất.',
            parameters: {
                type: 'object',
                properties: {
                    month: { type: 'number' },
                    year: { type: 'number' },
                    limit: { type: 'number', description: 'Số lượng, mặc định 5' }
                },
                required: ['month', 'year']
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'get_growth',
            description: 'Lấy tỷ lệ tăng trưởng so với kỳ trước.',
            parameters: {
                type: 'object',
                properties: {
                    month: { type: 'number' },
                    year: { type: 'number' },
                    product_name: { type: 'string' }
                },
                required: ['month', 'year']
            }
        }
    }
];
