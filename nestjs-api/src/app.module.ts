import { Module } from '@nestjs/common';
import { AnalyticsModule } from './analytics/analytics.module';
import { HealthModule } from './health/health.module';
import { ChatModule } from './chat/chat.module';

@Module({
    imports: [AnalyticsModule, HealthModule, ChatModule],
})
export class AppModule { }
