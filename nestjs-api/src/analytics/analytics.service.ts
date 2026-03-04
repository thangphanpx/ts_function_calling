import { Injectable } from '@nestjs/common';
import { FakeDataService } from './fake-data.service';

// ============================================================
// ANALYTICS SERVICE
// Tất cả logic xử lý dữ liệu, filter, aggregate
// ============================================================
@Injectable()
export class AnalyticsService {
    constructor(private readonly fakeData: FakeDataService) { }

    // ── DOANH SỐ ──────────────────────────────────────────────
    getSalesData(query: {
        product?: string;
        start_date?: string;
        end_date?: string;
        period?: string;
        region?: string;
    }) {
        const products = query.product
            ? [query.product.toUpperCase()]
            : ['ABC', 'XYZ', 'DEF'];

        // Lấy 6 tháng gần nhất nếu không có filter ngày
        let months = this.fakeData.getRecentMonths(6);

        if (query.start_date || query.end_date) {
            months = months.filter((m) => {
                if (query.start_date && m < query.start_date.substring(0, 7)) return false;
                if (query.end_date && m > query.end_date.substring(0, 7)) return false;
                return true;
            });
        }

        const results = [];
        for (const product of products) {
            for (const month of months) {
                const data = this.fakeData.generateSalesForProductMonth(product, month);
                if (query.region && query.region !== 'Toàn quốc') {
                    data.region = query.region;
                    data.revenue = Math.round(data.revenue * 0.3); // Giả lập 30% là 1 vùng
                }
                results.push(data);
            }
        }

        return {
            data: results,
            summary: {
                total_revenue: results.reduce((s, r) => s + r.revenue, 0),
                total_units: results.reduce((s, r) => s + r.units_sold, 0),
                avg_achievement: parseFloat(
                    (results.reduce((s, r) => s + r.achievement_rate, 0) / results.length).toFixed(1)
                ),
                period_count: months.length,
                products_count: products.length,
            },
            meta: {
                generated_at: new Date().toISOString(),
                filter: query,
                note: '[FAKE DATA] Dữ liệu giả để demo - kết nối DB thực khi triển khai',
            },
        };
    }

    // ── DOANH THU ─────────────────────────────────────────────
    getRevenueData(query: {
        start_date?: string;
        end_date?: string;
        period?: string;
        compare_previous?: boolean | string;
    }) {
        let months = this.fakeData.getRecentMonths(6);

        if (query.start_date || query.end_date) {
            months = months.filter((m) => {
                if (query.start_date && m < query.start_date.substring(0, 7)) return false;
                if (query.end_date && m > query.end_date.substring(0, 7)) return false;
                return true;
            });
        }

        const data = months.map((m) => this.fakeData.generateRevenueForMonth(m));
        const totalRevenue = data.reduce((s, r) => s + r.total_revenue, 0);
        const totalNetProfit = data.reduce((s, r) => s + r.net_profit, 0);

        return {
            data,
            summary: {
                total_revenue: totalRevenue,
                total_net_profit: totalNetProfit,
                avg_profit_margin: parseFloat(
                    (data.reduce((s, r) => s + r.profit_margin, 0) / data.length).toFixed(1)
                ),
                avg_growth: parseFloat(
                    (data.reduce((s, r) => s + r.growth_vs_last_period, 0) / data.length).toFixed(1)
                ),
            },
            meta: {
                generated_at: new Date().toISOString(),
                filter: query,
                note: '[FAKE DATA] Dữ liệu giả để demo',
            },
        };
    }

    // ── TĂNG TRƯỞNG ───────────────────────────────────────────
    getGrowthMetrics(query: {
        product?: string;
        period?: string;
        include_forecast?: boolean | string;
    }) {
        const products = query.product
            ? [query.product.toUpperCase()]
            : ['ABC', 'XYZ', 'DEF'];

        const period = query.period || '2025-03';
        const includeForecast =
            query.include_forecast === true || query.include_forecast === 'true';

        const data = products.map((p) =>
            this.fakeData.generateGrowthMetrics(p, period, includeForecast)
        );

        return {
            data,
            summary: {
                best_mom_growth: Math.max(...data.map((d) => d.mom_growth)),
                best_yoy_growth: Math.max(...data.map((d) => d.yoy_growth)),
                avg_mom_growth: parseFloat(
                    (data.reduce((s, d) => s + d.mom_growth, 0) / data.length).toFixed(1)
                ),
                overall_trend: data.every((d) => d.trend === 'up') ? 'positive' : 'mixed',
            },
            meta: {
                generated_at: new Date().toISOString(),
                filter: query,
                note: '[FAKE DATA] Dữ liệu giả để demo',
            },
        };
    }

    // ── TOP PRODUCTS ──────────────────────────────────────────
    getTopProducts(query: {
        limit?: number | string;
        period?: string;
        metric?: string;
    }) {
        const limit = Number(query.limit) || 5;
        const period = query.period || '2025-03';
        const metric = query.metric || 'revenue';

        const data = this.fakeData.generateTopProducts(limit, metric, period);

        return {
            data,
            meta: {
                generated_at: new Date().toISOString(),
                period,
                metric,
                note: '[FAKE DATA] Dữ liệu giả để demo',
            },
        };
    }

    // ── KẾ HOẠCH SẢN PHẨM ────────────────────────────────────
    generateProductPlan(body: {
        product: string;
        target_period: string;
        base_on_growth?: boolean;
        growth_target_percent?: number;
    }) {
        const product = body.product.toUpperCase();
        const growthTarget = body.growth_target_percent || 15;

        const plan = this.fakeData.generateProductPlan(product, body.target_period, growthTarget);

        return {
            ...plan,
            meta: {
                generated_at: new Date().toISOString(),
                growth_target_percent: growthTarget,
                base_on_growth: body.base_on_growth ?? true,
                note: '[FAKE DATA] Kế hoạch giả để demo - cần điều chỉnh theo dữ liệu thực',
            },
        };
    }

    // ── SO SÁNH ───────────────────────────────────────────────
    compareProducts(query: {
        products: string | string[];
        metric: string;
        period: string;
    }) {
        const productList = Array.isArray(query.products)
            ? query.products
            : String(query.products).split(',');

        const products = productList.map((p: string) => p.trim().toUpperCase());

        const result = this.fakeData.generateComparison(products, query.metric, query.period);

        return {
            ...result,
            meta: {
                generated_at: new Date().toISOString(),
                note: '[FAKE DATA] Dữ liệu giả để demo',
            },
        };
    }
}
