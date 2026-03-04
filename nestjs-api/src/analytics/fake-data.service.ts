// ============================================================
// FAKE DATA SERVICE
// Sinh ra dữ liệu giả thực tế để test chatbot mà không cần DB
// Dữ liệu có tính nhất quán: cùng product/period → cùng số
// ============================================================
import { Injectable } from '@nestjs/common';

@Injectable()
export class FakeDataService {
    // Seed cố định để dữ liệu nhất quán giữa các request
    private hash(str: string): number {
        let h = 0;
        for (let i = 0; i < str.length; i++) {
            h = Math.imul(31, h) + str.charCodeAt(i);
            h |= 0;
        }
        return Math.abs(h);
    }

    private rand(seed: string, min: number, max: number): number {
        const h = this.hash(seed);
        return min + (h % (max - min + 1));
    }

    private randFloat(seed: string, min: number, max: number, decimals = 1): number {
        const h = this.hash(seed);
        const val = min + ((h % 10000) / 10000) * (max - min);
        return parseFloat(val.toFixed(decimals));
    }

    // Danh sách N tháng gần nhất tính từ thời điểm hiện tại
    getRecentMonths(count = 6): string[] {
        const months: string[] = [];
        const now = new Date(); // ← Luôn dùng ngày thực tế
        for (let i = count - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        }
        return months;
    }

    // Sinh doanh số cho 1 sản phẩm, 1 tháng
    generateSalesForProductMonth(product: string, period: string) {
        const key = `${product}-${period}`;
        const baseRevenue = 1_200_000_000 + this.rand(`base-${product}`, 0, 800_000_000);
        // Tăng dần theo thời gian
        const [year, month] = period.split('-').map(Number);
        const monthIndex = (year - 2024) * 12 + month;
        const trend = 1 + monthIndex * 0.04; // +4% mỗi tháng

        const revenue = Math.round(baseRevenue * trend * (1 + this.rand(key + 'r', -5, 8) / 100));
        const unitPrice = this.rand(`price-${product}`, 800_000, 2_500_000);
        const unitsSold = Math.round(revenue / unitPrice);
        const targetMultiplier = 1 + this.rand(key + 't', 5, 15) / 100;
        const target = Math.round(revenue * targetMultiplier);
        const achievementRate = parseFloat(((revenue / target) * 100).toFixed(1));
        const growthRate = this.randFloat(key + 'g', 6, 28);

        return {
            product,
            period,
            revenue,
            units_sold: unitsSold,
            growth_rate: growthRate,
            target,
            achievement_rate: achievementRate,
            region: 'Toàn quốc',
            channel: 'Online + Offline',
        };
    }

    // Sinh dữ liệu doanh thu tháng
    generateRevenueForMonth(period: string) {
        const key = `rev-${period}`;
        const [year, month] = period.split('-').map(Number);
        const monthIndex = (year - 2024) * 12 + month;
        const trend = 1 + monthIndex * 0.04;

        const totalRevenue = Math.round(3_500_000_000 * trend * (1 + this.rand(key, -3, 5) / 100));
        const profitMargin = this.randFloat(key + 'pm', 18, 25);
        const grossProfitMargin = this.randFloat(key + 'gpm', 35, 45);
        const grossProfit = Math.round(totalRevenue * (grossProfitMargin / 100));
        const netProfit = Math.round(totalRevenue * (profitMargin / 100));
        const prevRevenue = Math.round(3_500_000_000 * (1 + (monthIndex - 1) * 0.04));
        const growth = parseFloat((((totalRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1));

        const prevPeriod = new Date(year, month - 2, 1);
        const prevPeriodStr = `${prevPeriod.getFullYear()}-${String(prevPeriod.getMonth() + 1).padStart(2, '0')}`;

        return {
            period,
            total_revenue: totalRevenue,
            gross_profit: grossProfit,
            net_profit: netProfit,
            profit_margin: profitMargin,
            comparison_period: prevPeriodStr,
            growth_vs_last_period: growth,
        };
    }

    // Sinh chỉ số tăng trưởng
    generateGrowthMetrics(product: string, period: string, includeForecast: boolean) {
        const key = `growth-${product}-${period}`;
        const momGrowth = this.randFloat(key + 'mom', 5, 22);
        const yoyGrowth = this.randFloat(key + 'yoy', 15, 35);
        const forecastRevenue = Math.round(4_500_000_000 * (1 + momGrowth / 100));
        const confidence = this.rand(key + 'conf', 78, 92);

        // Tháng hiện tại nếu không truyền period
        const currentPeriod = period || (() => {
            const now = new Date();
            return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        })();

        return {
            product,
            current_period: currentPeriod,
            mom_growth: momGrowth,
            yoy_growth: yoyGrowth,
            trend: momGrowth > 10 ? 'up' : momGrowth > 0 ? 'stable' : 'down',
            ...(includeForecast && {
                forecast_next_month: forecastRevenue,
                forecast_confidence: confidence,
            }),
        };
    }

    // Sinh top products
    generateTopProducts(limit: number, metric: string, period: string) {
        const products = ['ABC', 'XYZ', 'DEF', 'GHI', 'JKL', 'MNO', 'PQR'];
        return products.slice(0, limit).map((product, i) => {
            const key = `top-${product}-${period}-${metric}`;
            const baseRevenue = 4_500_000_000 - i * 700_000_000;
            const revenue = Math.round(baseRevenue * (1 + this.rand(key, -2, 5) / 100));
            return {
                product,
                revenue,
                growth: this.randFloat(key + 'g', 5, 30),
                units_sold: this.rand(key + 'u', 800, 2000),
                rank: i + 1,
                metric,
            };
        });
    }

    // Sinh kế hoạch sản phẩm
    generateProductPlan(product: string, targetPeriod: string, growthTargetPercent: number) {
        const key = `plan-${product}-${targetPeriod}`;
        const baseRevenue = 4_500_000_000;
        const revenueTarget = Math.round(baseRevenue * (1 + (growthTargetPercent || 15) / 100));
        const unitsTarget = this.rand(key + 'u', 1600, 2200);
        const budget = Math.round(revenueTarget * 0.08); // 8% revenue cho marketing

        return {
            product,
            period: targetPeriod,
            revenue_target: revenueTarget,
            units_target: unitsTarget,
            strategies: [
                `Tăng ngân sách quảng cáo digital lên ${budget.toLocaleString('vi-VN')}đ, tập trung Facebook Ads & Google Shopping`,
                `Ra mắt chương trình Flash Sale vào cuối tuần, giảm 15-20% để kích cầu`,
                `Mở rộng kênh phân phối thêm 3 tỉnh thành mới: Đà Nẵng, Cần Thơ, Bình Dương`,
                `Chương trình loyalty: tặng điểm thưởng gấp đôi cho khách mua từ lần 2 trở đi`,
                `Cải thiện tốc độ giao hàng: cam kết 24h nội thành, 48h ngoại thành`,
                `Bundle sản phẩm ${product} với phụ kiện để tăng giá trị đơn hàng trung bình`,
                `Tổ chức livestream bán hàng trên TikTok Shop và Shopee Live 3 buổi/tuần`,
            ],
            budget_allocation: budget,
            budget_breakdown: {
                digital_ads: Math.round(budget * 0.4),
                promotions: Math.round(budget * 0.25),
                logistics: Math.round(budget * 0.2),
                content_creation: Math.round(budget * 0.1),
                contingency: Math.round(budget * 0.05),
            },
            kpis: [
                {
                    name: 'Doanh thu',
                    target: revenueTarget,
                    unit: 'VNĐ',
                    measurement_frequency: 'Hàng tuần',
                },
                {
                    name: 'Số đơn hàng',
                    target: unitsTarget,
                    unit: 'Đơn',
                    measurement_frequency: 'Hàng ngày',
                },
                {
                    name: 'Tỷ lệ chuyển đổi',
                    target: this.randFloat(key + 'cr', 3, 5),
                    unit: '%',
                    measurement_frequency: 'Hàng tuần',
                },
                {
                    name: 'Giá trị đơn hàng trung bình (AOV)',
                    target: Math.round(revenueTarget / unitsTarget),
                    unit: 'VNĐ',
                    measurement_frequency: 'Hàng tuần',
                },
                {
                    name: 'Chi phí thu hút 1 khách (CAC)',
                    target: this.rand(key + 'cac', 80_000, 150_000),
                    unit: 'VNĐ',
                    measurement_frequency: 'Hàng tháng',
                },
                {
                    name: 'Tỷ lệ khách hàng quay lại',
                    target: this.randFloat(key + 'ret', 25, 40),
                    unit: '%',
                    measurement_frequency: 'Hàng tháng',
                },
                {
                    name: 'Customer Satisfaction Score (CSAT)',
                    target: 4.5,
                    unit: 'Điểm/5',
                    measurement_frequency: 'Hàng tháng',
                },
            ],
            risks: [
                'Cạnh tranh tăng cao từ đối thủ có thể ảnh hưởng đến thị phần',
                'Biến động giá nguyên vật liệu ảnh hưởng đến biên lợi nhuận',
                'Thời tiết hoặc dịch bệnh có thể gián đoạn chuỗi cung ứng',
            ],
            action_timeline: [
                { week: 'Tuần 1', actions: ['Kick-off campaign, setup quảng cáo', 'Ký hợp đồng KOL/KOC'] },
                { week: 'Tuần 2', actions: ['Chạy thử Flash Sale nhỏ để test', 'Mở kênh mới tại các tỉnh'] },
                { week: 'Tuần 3', actions: ['Flash Sale chính thức', 'Livestream cao điểm'] },
                { week: 'Tuần 4', actions: ['Tổng kết, đánh giá KPI', 'Điều chỉnh chiến lược tháng sau'] },
            ],
        };
    }

    // So sánh sản phẩm
    generateComparison(products: string[], metric: string, period: string) {
        const result: any = { metric, period, comparison: {} };
        products.forEach((product, i) => {
            const key = `cmp-${product}-${period}`;
            result.comparison[product] = {
                revenue: Math.round(4_500_000_000 - i * 700_000_000) * (1 + this.rand(key, -3, 5) / 100),
                growth: this.randFloat(key + 'g', 5, 28),
                units_sold: this.rand(key + 'u', 800, 2000),
                market_share: this.randFloat(key + 'ms', 10, 35),
                rank: i + 1,
            };
        });
        result.winner = products[0];
        result.insight = `${products[0]} đang dẫn đầu về ${metric} trong kỳ ${period}`;
        return result;
    }
}
