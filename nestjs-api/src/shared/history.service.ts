import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system' | 'tool';
    content: string;
    created_at?: string;
}

@Injectable()
export class HistoryService implements OnModuleInit {
    private readonly dbPath = path.join(process.cwd(), 'data-messages.json');
    private data: Record<string, ChatMessage[]> = {};

    async onModuleInit() {
        try {
            const dir = path.dirname(this.dbPath);
            // Ensure the directory exists
            await fs.mkdir(dir, { recursive: true });

            const fileContent = await fs.readFile(this.dbPath, 'utf8');
            this.data = JSON.parse(fileContent);
        } catch (e) {
            console.log('Initialize new inline-db for conversations...');
            this.data = {};
            await this.saveToFile();
        }
    }

    private async saveToFile() {
        await fs.writeFile(this.dbPath, JSON.stringify(this.data, null, 2));
    }

    async getHistory(userId: string, limit = 20) {
        const userHistory = this.data[userId] || [];
        return userHistory.slice(-limit);
    }

    async saveMessage(userId: string, role: string, content: string) {
        if (!this.data[userId]) {
            this.data[userId] = [];
        }
        this.data[userId].push({
            role: role as any,
            content,
            created_at: new Date().toISOString(),
        });
        await this.saveToFile();
    }

    async clearHistory(userId: string) {
        delete this.data[userId];
        await this.saveToFile();
    }
}
