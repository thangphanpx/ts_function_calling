import { FunctionDeclaration, SchemaType } from '@google/generative-ai';

// ============================================================
// FUNCTION DECLARATIONS - Gemini Function Calling Schema
// 
// Đây là phần quan trọng nhất: định nghĩa schema để Gemini biết
// khi nào cần gọi function nào và truyền tham số gì.
// ============================================================

export const analyticsFunctions: FunctionDeclaration[] = [
    {
        name: 'getSalesData',
        description:
            'Lấy dữ liệu doanh số bán hàng của sản phẩm theo khoảng thời gian. ' +
            'Dùng khi người dùng hỏi về doanh số, số lượng bán, tỷ lệ hoàn thành mục tiêu.',
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                product: {
                    type: SchemaType.STRING,
                    description: 'Tên sản phẩm cần xem doanh số (ví dụ: ABC, XYZ). Để trống để lấy tất cả sản phẩm.',
                },
                start_date: {
                    type: SchemaType.STRING,
                    description: 'Ngày bắt đầu lọc dữ liệu, định dạng YYYY-MM-DD hoặc YYYY-MM',
                },
                end_date: {
                    type: SchemaType.STRING,
                    description: 'Ngày kết thúc lọc dữ liệu, định dạng YYYY-MM-DD hoặc YYYY-MM',
                },
                period: {
                    type: SchemaType.STRING,
                    enum: ['monthly', 'quarterly', 'yearly'],
                    description: 'Chu kỳ tổng hợp dữ liệu: monthly (tháng), quarterly (quý), yearly (năm)',
                },
                region: {
                    type: SchemaType.STRING,
                    description: 'Khu vực địa lý cần lọc (ví dụ: Hà Nội, TP.HCM, Toàn quốc)',
                },
            },
            required: [],
        },
    },

    {
        name: 'getRevenueData',
        description:
            'Lấy dữ liệu doanh thu, lợi nhuận gộp, lợi nhuận ròng và biên lợi nhuận. ' +
            'Dùng khi người dùng hỏi về doanh thu, lợi nhuận, tài chính.',
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                start_date: {
                    type: SchemaType.STRING,
                    description: 'Ngày bắt đầu, định dạng YYYY-MM-DD hoặc YYYY-MM',
                },
                end_date: {
                    type: SchemaType.STRING,
                    description: 'Ngày kết thúc, định dạng YYYY-MM-DD hoặc YYYY-MM',
                },
                period: {
                    type: SchemaType.STRING,
                    enum: ['monthly', 'quarterly', 'yearly'],
                    description: 'Chu kỳ tổng hợp dữ liệu',
                },
                compare_previous: {
                    type: SchemaType.BOOLEAN,
                    description: 'Có so sánh với kỳ trước không (true/false)',
                },
            },
            required: [],
        },
    },

    {
        name: 'getGrowthMetrics',
        description:
            'Lấy chỉ số tăng trưởng MoM (tháng/tháng), YoY (năm/năm) và dự báo tháng tới. ' +
            'Dùng khi người dùng hỏi về tốc độ tăng trưởng, xu hướng, dự báo.',
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                product: {
                    type: SchemaType.STRING,
                    description: 'Tên sản phẩm cần xem chỉ số tăng trưởng',
                },
                period: {
                    type: SchemaType.STRING,
                    description: 'Kỳ xem tăng trưởng, định dạng YYYY-MM',
                },
                include_forecast: {
                    type: SchemaType.BOOLEAN,
                    description: 'Có bao gồm dự báo tháng tới không',
                },
            },
            required: [],
        },
    },

    {
        name: 'getTopProducts',
        description:
            'Lấy danh sách top sản phẩm bán chạy nhất theo doanh thu, số lượng hoặc tăng trưởng. ' +
            'Dùng khi người dùng hỏi sản phẩm nào đang làm tốt nhất.',
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                limit: {
                    type: SchemaType.NUMBER,
                    description: 'Số lượng sản phẩm cần lấy (mặc định 5)',
                },
                period: {
                    type: SchemaType.STRING,
                    description: 'Kỳ thống kê, định dạng YYYY-MM hoặc YYYY-QQ',
                },
                metric: {
                    type: SchemaType.STRING,
                    enum: ['revenue', 'units', 'growth'],
                    description: 'Tiêu chí xếp hạng: revenue (doanh thu), units (số lượng), growth (tăng trưởng)',
                },
            },
            required: [],
        },
    },

    {
        name: 'generateProductPlan',
        description:
            'Tạo kế hoạch phát triển sản phẩm cho kỳ tới dựa trên dữ liệu tăng trưởng hiện tại. ' +
            'Dùng khi người dùng yêu cầu lập kế hoạch, đặt mục tiêu, chiến lược phát triển.',
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                product: {
                    type: SchemaType.STRING,
                    description: 'Tên sản phẩm cần lập kế hoạch',
                },
                target_period: {
                    type: SchemaType.STRING,
                    description: 'Kỳ kế hoạch, ví dụ: 2025-04 (tháng 4/2025)',
                },
                base_on_growth: {
                    type: SchemaType.BOOLEAN,
                    description: 'Có dựa trên tốc độ tăng trưởng hiện tại để tính mục tiêu không',
                },
                growth_target_percent: {
                    type: SchemaType.NUMBER,
                    description: 'Mục tiêu tăng trưởng % so với kỳ trước (ví dụ: 15 nghĩa là +15%)',
                },
            },
            required: ['product', 'target_period'],
        },
    },

    {
        name: 'compareProducts',
        description:
            'So sánh hiệu suất của nhiều sản phẩm theo cùng một tiêu chí. ' +
            'Dùng khi người dùng muốn so sánh các sản phẩm với nhau.',
        parameters: {
            type: SchemaType.OBJECT,
            properties: {
                products: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING },
                    description: 'Danh sách tên sản phẩm cần so sánh',
                },
                metric: {
                    type: SchemaType.STRING,
                    enum: ['revenue', 'growth', 'units'],
                    description: 'Tiêu chí so sánh',
                },
                period: {
                    type: SchemaType.STRING,
                    description: 'Kỳ so sánh',
                },
            },
            required: ['products', 'metric', 'period'],
        },
    },
];
