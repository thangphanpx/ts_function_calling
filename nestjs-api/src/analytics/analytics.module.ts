import { Module } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { FakeDataService } from './fake-data.service';

@Module({
    controllers: [AnalyticsController],
    providers: [AnalyticsService, FakeDataService],
    exports: [AnalyticsService],
})
export class AnalyticsModule { }
