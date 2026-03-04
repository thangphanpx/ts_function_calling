import { Module } from '@nestjs/common';
import { AnalyticsModule } from './analytics/analytics.module';
import { HealthModule } from './health/health.module';

@Module({
    imports: [AnalyticsModule, HealthModule],
})
export class AppModule { }
