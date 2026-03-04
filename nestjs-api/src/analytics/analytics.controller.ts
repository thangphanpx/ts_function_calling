import {
    Controller,
    Get,
    Post,
    Query,
    Body,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

// ============================================================
// ANALYTICS CONTROLLER
// Nhận request từ chatbot, chuyển đến service
// ============================================================
@Controller('analytics')
export class AnalyticsController {
    constructor(private readonly analyticsService: AnalyticsService) { }

    /**
     * GET /api/analytics/sales
     * Dữ liệu doanh số bán hàng
     *
     * Query params:
     *   product    - Tên sản phẩm (ABC, XYZ, ...)
     *   start_date - YYYY-MM hoặc YYYY-MM-DD
     *   end_date   - YYYY-MM hoặc YYYY-MM-DD
     *   period     - monthly | quarterly | yearly
     *   region     - Khu vực
     */
    @Get('sales')
    getSales(
        @Query('product') product?: string,
        @Query('start_date') start_date?: string,
        @Query('end_date') end_date?: string,
        @Query('period') period?: string,
        @Query('region') region?: string,
    ) {
        return this.analyticsService.getSalesData({
            product,
            start_date,
            end_date,
            period,
            region,
        });
    }

    /**
     * GET /api/analytics/revenue
     * Dữ liệu doanh thu và lợi nhuận
     */
    @Get('revenue')
    getRevenue(
        @Query('start_date') start_date?: string,
        @Query('end_date') end_date?: string,
        @Query('period') period?: string,
        @Query('compare_previous') compare_previous?: string,
    ) {
        return this.analyticsService.getRevenueData({
            start_date,
            end_date,
            period,
            compare_previous: compare_previous === 'true',
        });
    }

    /**
     * GET /api/analytics/growth
     * Chỉ số tăng trưởng MoM, YoY và dự báo
     */
    @Get('growth')
    getGrowth(
        @Query('product') product?: string,
        @Query('period') period?: string,
        @Query('include_forecast') include_forecast?: string,
    ) {
        return this.analyticsService.getGrowthMetrics({
            product,
            period,
            include_forecast: include_forecast === 'true',
        });
    }

    /**
     * GET /api/analytics/top-products
     * Top sản phẩm bán chạy nhất
     */
    @Get('top-products')
    getTopProducts(
        @Query('limit') limit?: string,
        @Query('period') period?: string,
        @Query('metric') metric?: string,
    ) {
        return this.analyticsService.getTopProducts({ limit, period, metric });
    }

    /**
     * POST /api/analytics/product-plan
     * Tạo kế hoạch phát triển sản phẩm
     *
     * Body:
     *   product              - Tên sản phẩm (bắt buộc)
     *   target_period        - Tháng kế hoạch, YYYY-MM (bắt buộc)
     *   base_on_growth       - Dựa trên tốc độ tăng trưởng
     *   growth_target_percent - Mục tiêu tăng trưởng %
     */
    @Post('product-plan')
    @HttpCode(HttpStatus.OK)
    generateProductPlan(
        @Body()
        body: {
            product: string;
            target_period: string;
            base_on_growth?: boolean;
            growth_target_percent?: number;
        },
    ) {
        return this.analyticsService.generateProductPlan(body);
    }

    /**
     * GET /api/analytics/compare
     * So sánh sản phẩm
     *
     * Query params:
     *   products - "ABC,XYZ" (comma-separated)
     *   metric   - revenue | growth | units
     *   period   - YYYY-MM hoặc YYYY-QQ
     */
    @Get('compare')
    compareProducts(
        @Query('products') products?: string,
        @Query('metric') metric?: string,
        @Query('period') period?: string,
    ) {
        return this.analyticsService.compareProducts({
            products: products?.split(',') || [],
            metric: metric || 'revenue',
            period: period || '2025-Q1',
        });
    }
}
