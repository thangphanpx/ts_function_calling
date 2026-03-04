import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';

export const AVAILABLE_MODELS = [
    { id: 'free-forever', name: 'Free Forever', desc: 'Auto fallback $0' },
    { id: 'gc/gemini-2.0-flash', name: 'Gemini 2.0 Flash', desc: '180K/tháng free' },
    { id: 'if/kimi-k2-thinking', name: 'Kimi K2', desc: 'Unlimited free' },
    { id: 'if/glm-4.7', name: 'GLM 4.7', desc: 'Unlimited free' },
    { id: 'qw/qwen3-coder-plus', name: 'Qwen3 Coder', desc: 'Unlimited free' },
];

@Injectable()
export class LlmService {
    getClient() {
        return new OpenAI({
            baseURL: process.env.NINE_ROUTER_URL || 'http://localhost:20128/v1',  // 9Router local
            apiKey: process.env.NINE_ROUTER_KEY || 'no-key'    // Key từ dashboard
        });
    }
}
