import axios, { AxiosInstance } from 'axios';
import * as dotenv from 'dotenv';

dotenv.config();

// ============================================================
// NestJS API Client
// Chỉ là HTTP client - không chứa bất kỳ mock/fake data nào.
// Toàn bộ data (kể cả fake) được NestJS API xử lý và trả về JSON.
// ============================================================

class NestJSApiClient {
    private client: AxiosInstance;

    constructor() {
        const baseURL = process.env.NESTJS_API_BASE_URL || 'http://localhost:3001/api';

        this.client = axios.create({
            baseURL,
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json',
                ...(process.env.NESTJS_API_KEY && {
                    'x-api-key': process.env.NESTJS_API_KEY,
                }),
            },
        });

        if (process.env.DEBUG === 'true') {
            this.client.interceptors.request.use((config) => {
                console.log(`\n[API →] ${config.method?.toUpperCase()} ${baseURL}${config.url}`);
                if (config.params) console.log(`        params:`, config.params);
                if (config.data) console.log(`        body:`, config.data);
                return config;
            });

            this.client.interceptors.response.use((response) => {
                console.log(`[API ←] ${response.status} ${response.config.url}`);
                return response;
            });
        }
    }

    async get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
        const response = await this.client.get<T>(path, { params });
        return response.data;
    }

    async post<T>(path: string, data?: Record<string, unknown>): Promise<T> {
        const response = await this.client.post<T>(path, data);
        return response.data;
    }
}

const apiClient = new NestJSApiClient();

// ============================================================
// API FUNCTION WRAPPERS
// Mỗi function map 1-1 với 1 endpoint NestJS.
// Không có fallback, không có mock - lỗi sẽ được ném lên chatbot.
// ============================================================

/**
 * GET /api/analytics/sales
 * Doanh số sản phẩm theo khoảng thời gian
 */
export async function getSalesData(params: {
    product?: string;
    start_date?: string;
    end_date?: string;
    period?: string;
    region?: string;
}): Promise<unknown> {
    return apiClient.get('/analytics/sales', params as Record<string, unknown>);
}

/**
 * GET /api/analytics/revenue
 * Doanh thu, lợi nhuận gộp, lợi nhuận ròng
 */
export async function getRevenueData(params: {
    start_date?: string;
    end_date?: string;
    period?: string;
    compare_previous?: boolean;
}): Promise<unknown> {
    return apiClient.get('/analytics/revenue', params as Record<string, unknown>);
}

/**
 * GET /api/analytics/growth
 * Chỉ số tăng trưởng MoM, YoY và dự báo tháng tới
 */
export async function getGrowthMetrics(params: {
    product?: string;
    period?: string;
    include_forecast?: boolean;
}): Promise<unknown> {
    return apiClient.get('/analytics/growth', params as Record<string, unknown>);
}

/**
 * GET /api/analytics/top-products
 * Top sản phẩm bán chạy nhất
 */
export async function getTopProducts(params: {
    limit?: number;
    period?: string;
    metric?: string;
}): Promise<unknown> {
    return apiClient.get('/analytics/top-products', params as Record<string, unknown>);
}

/**
 * POST /api/analytics/product-plan
 * Tạo kế hoạch phát triển sản phẩm
 */
export async function generateProductPlan(params: {
    product: string;
    target_period: string;
    base_on_growth?: boolean;
    growth_target_percent?: number;
}): Promise<unknown> {
    return apiClient.post('/analytics/product-plan', params as Record<string, unknown>);
}

/**
 * GET /api/analytics/compare
 * So sánh hiệu suất giữa các sản phẩm
 */
export async function compareProducts(params: {
    products: string[];
    metric: string;
    period: string;
}): Promise<unknown> {
    return apiClient.get('/analytics/compare', {
        products: params.products.join(','), // NestJS nhận comma-separated string
        metric: params.metric,
        period: params.period,
    });
}
