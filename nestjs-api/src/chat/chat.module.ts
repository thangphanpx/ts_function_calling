import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { InternalModule } from '../internal/internal.module';
import { LlmService } from '../shared/llm.service';
import { HistoryService } from '../shared/history.service';

@Module({
    imports: [InternalModule],
    controllers: [ChatController],
    providers: [ChatService, LlmService, HistoryService],
})
export class ChatModule { }
