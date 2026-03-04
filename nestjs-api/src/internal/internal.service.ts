import { Injectable } from '@nestjs/common';
import { AnalyticsService } from '../analytics/analytics.service';

@Injectable()
export class InternalService {
    constructor(private readonly analytics: AnalyticsService) { }

    async runTool(name: string, args: any): Promise<string> {
        try {
            let res;
            switch (name) {
                case 'get_revenue':
                    // month, year are separate in args?
                    // AnalyticsService.getRevenueData takes start_date, end_date
                    // let's transform month/year if we have them
                    const date = args.year && args.month
                        ? `${args.year}-${String(args.month).padStart(2, '0')}`
                        : undefined;
                    res = this.analytics.getRevenueData({ start_date: date, end_date: date });
                    break;
                case 'get_top_products':
                    res = this.analytics.getTopProducts({
                        limit: args.limit,
                        period: args.year && args.month ? `${args.year}-${String(args.month).padStart(2, '0')}` : undefined
                    });
                    break;
                case 'get_growth':
                    res = this.analytics.getGrowthMetrics({
                        product: args.product_name,
                        period: args.year && args.month ? `${args.year}-${String(args.month).padStart(2, '0')}` : undefined
                    });
                    break;
                default:
                    return 'Tool is not available';
            }
            return JSON.stringify(res);
        } catch (e: any) {
            return `API Call Error: ${e.message}`;
        }
    }
}
