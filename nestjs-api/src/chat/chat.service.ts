import { Injectable } from '@nestjs/common';
import { Response } from 'express';
import { LlmService } from '../shared/llm.service';
import { HistoryService } from '../shared/history.service';
import { InternalService } from '../internal/internal.service';
import { SYSTEM_PROMPT, TOOLS } from './chat.constants';

@Injectable()
export class ChatService {
    constructor(
        private llm: LlmService,
        private history: HistoryService,
        private internal: InternalService,
    ) { }

    async chat(userId: string, message: string, model: string, res: Response) {
        const history = await this.history.getHistory(userId);
        await this.history.saveMessage(userId, 'user', message);

        const messages: any[] = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history.map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: message }
        ];

        const client = this.llm.getClient();

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        let fullReply = '';

        while (true) {
            try {
                const response = await client.chat.completions.create({
                    model,
                    messages,
                    tools: TOOLS,
                    tool_choice: 'auto',
                    max_tokens: 1500,
                    stream: false
                });

                const choice = response.choices[0];

                if (choice.finish_reason === 'stop') {
                    const text = choice.message.content || '';
                    fullReply = text;
                    res.write(`data: ${JSON.stringify({ text })}\n\n`);
                    break;
                }

                if (choice.finish_reason === 'tool_calls') {
                    messages.push(choice.message);
                    for (const toolCall of choice.message.tool_calls!) {
                        const call = toolCall as any;
                        const args = JSON.parse(call.function.arguments);
                        const result = await this.internal.runTool(call.function.name, args);
                        messages.push({
                            role: 'tool',
                            tool_call_id: toolCall.id,
                            content: result
                        });
                    }
                } else {
                    // Unhandled reason, just finish
                    break;
                }
            } catch (e: any) {
                console.error('LLM Error:', e);
                res.write(`data: ${JSON.stringify({ error: e.message })}\n\n`);
                break;
            }
        }

        await this.history.saveMessage(userId, 'assistant', fullReply);
        res.write('data: [DONE]\n\n');
        res.end();
    }
}
