import { Module } from '@nestjs/common';
import { InternalService } from './internal.service';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
    imports: [AnalyticsModule],
    providers: [InternalService],
    exports: [InternalService],
})
export class InternalModule { }
