// ============================================================
// NESTJS REFERENCE IMPLEMENTATION
// 
// Đây là ví dụ về cách implement các endpoint trong NestJS
// Bạn cần tạo các endpoint này trong NestJS project của mình
// ============================================================

/*
// analytics.controller.ts
import { Controller, Get, Post, Query, Body } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('api/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  // GET /api/analytics/sales?product=ABC&period=monthly
  @Get('sales')
  async getSales(
    @Query('product') product?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
    @Query('period') period?: string,
    @Query('region') region?: string,
  ) {
    return this.analyticsService.getSalesData({ product, startDate, endDate, period, region });
  }

  // GET /api/analytics/revenue?compare_previous=true
  @Get('revenue')
  async getRevenue(
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
    @Query('period') period?: string,
    @Query('compare_previous') comparePrevious?: boolean,
  ) {
    return this.analyticsService.getRevenueData({ startDate, endDate, period, comparePrevious });
  }

  // GET /api/analytics/growth?product=ABC&include_forecast=true
  @Get('growth')
  async getGrowth(
    @Query('product') product?: string,
    @Query('period') period?: string,
    @Query('include_forecast') includeForecast?: boolean,
  ) {
    return this.analyticsService.getGrowthMetrics({ product, period, includeForecast });
  }

  // GET /api/analytics/top-products?limit=5&metric=revenue
  @Get('top-products')
  async getTopProducts(
    @Query('limit') limit?: number,
    @Query('period') period?: string,
    @Query('metric') metric?: string,
  ) {
    return this.analyticsService.getTopProducts({ limit, period, metric });
  }

  // POST /api/analytics/product-plan
  @Post('product-plan')
  async generatePlan(@Body() body: {
    product: string;
    target_period: string;
    base_on_growth: boolean;
    growth_target_percent?: number;
  }) {
    return this.analyticsService.generateProductPlan(body);
  }

  // GET /api/analytics/compare?products=ABC,XYZ&metric=revenue&period=2025-Q1
  @Get('compare')
  async compareProducts(
    @Query('products') products: string,
    @Query('metric') metric: string,
    @Query('period') period: string,
  ) {
    return this.analyticsService.compareProducts({
      products: products.split(','),
      metric,
      period,
    });
  }
}
*/

/*
// analytics.service.ts - Query thực tế từ DB
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(SalesEntity)
    private salesRepo: Repository<SalesEntity>,
    // ... other repos
  ) {}

  async getSalesData(params: { product?: string; startDate?: string; endDate?: string; period?: string; region?: string; }) {
    const query = this.salesRepo.createQueryBuilder('sales')
      .select([
        'sales.product',
        'DATE_FORMAT(sales.date, "%Y-%m") as period',
        'SUM(sales.revenue) as revenue',
        'SUM(sales.units_sold) as units_sold',
        '(SUM(sales.revenue) / sales.target * 100) as achievement_rate',
      ])
      .groupBy('sales.product, period');

    if (params.product) query.where('sales.product = :product', { product: params.product });
    if (params.startDate) query.andWhere('sales.date >= :startDate', { startDate: params.startDate });
    if (params.endDate) query.andWhere('sales.date <= :endDate', { endDate: params.endDate });

    return query.getRawMany();
  }

  // ... implement các method khác tương tự
}
*/

export const NESTJS_ENDPOINTS = {
    BASE_URL: 'http://localhost:3000/api',
    ENDPOINTS: {
        SALES: 'GET /analytics/sales',
        REVENUE: 'GET /analytics/revenue',
        GROWTH: 'GET /analytics/growth',
        TOP_PRODUCTS: 'GET /analytics/top-products',
        PRODUCT_PLAN: 'POST /analytics/product-plan',
        COMPARE: 'GET /analytics/compare',
    },
};
