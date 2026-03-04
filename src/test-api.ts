import * as dotenv from 'dotenv';
dotenv.config();

// ============================================================
// TEST API - Kiểm tra NestJS API endpoints
// ============================================================

import {
    getSalesData,
    getRevenueData,
    getGrowthMetrics,
    getTopProducts,
    generateProductPlan,
    compareProducts,
} from './api-functions';

async function testAll(): Promise<void> {
    console.log('🧪 Testing NestJS API Functions...\n');

    const tests = [
        {
            name: 'getSalesData (ABC, 3 tháng gần nhất)',
            fn: () => getSalesData({ product: 'ABC', period: 'monthly' }),
        },
        {
            name: 'getRevenueData (Q1 2025)',
            fn: () => getRevenueData({ start_date: '2025-01', end_date: '2025-03', compare_previous: true }),
        },
        {
            name: 'getGrowthMetrics (ABC)',
            fn: () => getGrowthMetrics({ product: 'ABC', include_forecast: true }),
        },
        {
            name: 'getTopProducts (Top 3)',
            fn: () => getTopProducts({ limit: 3, metric: 'revenue' }),
        },
        {
            name: 'generateProductPlan (ABC tháng 4)',
            fn: () => generateProductPlan({ product: 'ABC', target_period: '2025-04', base_on_growth: true, growth_target_percent: 15 }),
        },
        {
            name: 'compareProducts (ABC vs XYZ)',
            fn: () => compareProducts({ products: ['ABC', 'XYZ'], metric: 'revenue', period: '2025-Q1' }),
        },
    ];

    for (const test of tests) {
        process.stdout.write(`  ⏳ ${test.name}... `);
        try {
            const result = await test.fn();
            console.log(`✅ OK`);
            if (process.env.DEBUG === 'true') {
                console.log(JSON.stringify(result, null, 2));
            }
        } catch (error) {
            console.log(`❌ FAIL: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    console.log('\n✅ Test hoàn thành!');
}

testAll().catch(console.error);
