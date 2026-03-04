import { Controller, Post, Delete, Body, Param, Res, Get } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { HistoryService } from '../shared/history.service';
import { AVAILABLE_MODELS } from '../shared/llm.service';

@Controller('api')
export class ChatController {
    constructor(
        private chat: ChatService,
        private history: HistoryService
    ) { }

    @Get('models')
    getModels() {
        return AVAILABLE_MODELS;
    }

    @Post('chat')
    async processChat(@Body() body: any, @Res() res: Response) {
        const { user_id, message, model = 'free-forever' } = body;
        await this.chat.chat(user_id, message, model, res);
    }

    @Delete('chat/:userId')
    async clear(@Param('userId') userId: string) {
        await this.history.clearHistory(userId);
        return { ok: true };
    }
}
