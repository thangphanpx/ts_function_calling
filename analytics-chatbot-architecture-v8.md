# Analytics Chatbot — Full Stack Guide v8 (9Router)

## Tech Stack

```
┌─────────────────────────────────────────┐
│           Next.js 14 (Frontend)         │
│     TailwindCSS + shadcn/ui             │
│     Model Selector UI                   │
└──────────────────┬──────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│           NestJS (Backend)              │
│  ┌─────────────────┐  ┌──────────────┐  │
│  │  Function       │  │  Internal    │  │
│  │  Calling        │  │  Service     │  │
│  │  (OpenAI SDK)   │  │  (axios)     │  │
│  └────────┬────────┘  └──────┬───────┘  │
└───────────┼──────────────────┼──────────┘
            ↓                  ↓
┌───────────────────────┐  ┌──────────────────────┐
│  9Router :20128       │  │  Existing REST API    │
│  Smart 3-tier fallback│  │  (BE có sẵn)          │
│  ┌───────────────┐    │  ├──────────────────────┤
│  │ Tier 1: Free  │    │  │  PostgreSQL           │
│  │ Gemini CLI    │    │  │  (conversations)      │
│  │ 180K/tháng    │    │  └──────────────────────┘
│  ├───────────────┤    │
│  │ Tier 2: Free  │    │
│  │ iFlow / Kiro  │    │
│  │ Unlimited     │    │
│  ├───────────────┤    │
│  │ Tier 3: Free  │    │
│  │ Qwen          │    │
│  │ Unlimited     │    │
│  └───────────────┘    │
└───────────────────────┘
```

> **9Router** là AI proxy viết bằng Node.js, hỗ trợ 10+ providers, smart fallback 3 tầng, có dashboard theo dõi. Request trỏ vào `localhost:20128` — $0 chi phí với free providers.

---

## Tại sao dùng 9Router

```
Rotate key tự code:          9Router:
───────────────────          ────────
Tự viết rotate logic         Tự động xử lý
Chỉ Gemini API key           10+ providers
Không dashboard              Dashboard :20128
Tự handle 429                Smart fallback 3 tầng
Chỉ 1 loại model             Gemini + iFlow + Qwen + Kiro...
```

---

## Flow conversation thực tế

```
Tin 1: "doanh thu tháng 1?"
→ LLM gọi get_revenue(month=1, year=2024)
→ axios GET /api/revenue?month=1&year=2024
→ BE trả JSON → LLM tổng hợp → "Tháng 1: 450M"
→ Lưu history

Tin 2: "tăng trưởng so với tháng trước?"
→ LLM gọi get_growth(month=1, year=2024)
→ BE trả JSON → LLM tổng hợp → "Tăng 15%"
→ Lưu history

Tin 3: "lập kế hoạch sản phẩm ABC tháng tới"
→ LLM đọc history → đã có đủ data
→ KHÔNG gọi tool → tổng hợp context → kế hoạch ✓

Tin 4: "lập kế hoạch ABC" (hỏi thẳng, chưa có data)
→ LLM chưa có data → tự gọi tool → lập kế hoạch ✓
```

---

## Project Structure

```
analytics-chatbot/
├── docker-compose.yml
├── .env
│
├── backend/                    # NestJS
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── chat/
│       │   ├── chat.module.ts
│       │   ├── chat.controller.ts
│       │   ├── chat.service.ts
│       │   └── chat.constants.ts
│       ├── internal/
│       │   ├── internal.module.ts
│       │   └── internal.service.ts
│       └── shared/
│           ├── llm.service.ts      # Trỏ vào 9Router
│           └── history.service.ts
│
└── frontend/
    ├── .env.local
    ├── app/
    │   ├── page.tsx
    │   └── api/
    │       ├── chat/route.ts
    │       └── models/route.ts
    └── components/
        └── ChatBox.tsx
```

---

## Setup 9Router

### Cách 1: npm global (dev)

```bash
npm install -g 9router
9router
# Dashboard mở tại http://localhost:20128
```

### Cách 2: Docker (production)

```bash
# docker-compose.yml đã có sẵn bên dưới
docker-compose up -d 9router
```

### Connect FREE providers

```
Dashboard → Providers → Gemini CLI → OAuth login (Google account)
Dashboard → Providers → iFlow      → Connect (không cần login)
Dashboard → Providers → Kiro       → OAuth login
Dashboard → Providers → Qwen       → Connect
```

### Tạo Combo free-forever

```
Dashboard → Combos → Create:

Name: free-forever
  1. gc/gemini-2.0-flash    ← Tier 1: 180K req/tháng
  2. if/kimi-k2-thinking    ← Tier 2: unlimited free
  3. qw/qwen3-coder-plus    ← Tier 3: unlimited free

→ Tự fallback khi tier trước hết quota
```

### Lấy API key

```
Dashboard → Keys → Create Key → Copy
→ Paste vào NINE_ROUTER_KEY trong .env
```

---

## Docker Compose

```yaml
version: "3.8"
services:
  9router:
    image: node:20-alpine
    working_dir: /app
    command: sh -c "npm install -g 9router && 9router"
    ports:
      - "20128:20128"
    volumes:
      - ./9router-data:/root/.9router
    environment:
      PORT: 20128
      NEXT_PUBLIC_BASE_URL: http://9router:20128
    restart: always

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    env_file: .env
    depends_on:
      - 9router
    restart: always
```

---

## .env

```bash
# 9Router
NINE_ROUTER_URL=http://9router:20128/v1      # Trong Docker
# NINE_ROUTER_URL=http://localhost:20128/v1  # Dev local
NINE_ROUTER_KEY=your-key-from-dashboard      # Dashboard → Keys

# BE có sẵn
EXISTING_BE_URL=https://your-existing-api.com
EXISTING_BE_TOKEN=your-token

# DB (chỉ conversations)
DATABASE_URL=postgresql://user:pass@your-host/mydb

FASTAPI_URL=http://localhost:8000
```

---

## Backend — NestJS

### package.json

```json
{
  "dependencies": {
    "@nestjs/common": "^10",
    "@nestjs/core": "^10",
    "@nestjs/platform-express": "^10",
    "openai": "^4",
    "pg": "^8",
    "axios": "^1",
    "reflect-metadata": "^0.1",
    "rxjs": "^7"
  }
}
```

---

### shared/llm.service.ts

```typescript
import { Injectable } from "@nestjs/common"
import OpenAI from "openai"

export const AVAILABLE_MODELS = [
  { id: "free-forever",          name: "Free Forever",      desc: "Auto fallback $0" },
  { id: "gc/gemini-2.0-flash",   name: "Gemini 2.0 Flash",  desc: "180K/tháng free" },
  { id: "if/kimi-k2-thinking",   name: "Kimi K2",           desc: "Unlimited free" },
  { id: "if/glm-4.7",            name: "GLM 4.7",           desc: "Unlimited free" },
  { id: "qw/qwen3-coder-plus",   name: "Qwen3 Coder",       desc: "Unlimited free" },
]

@Injectable()
export class LlmService {
  getClient() {
    return new OpenAI({
      baseURL: process.env.NINE_ROUTER_URL,  // 9Router local
      apiKey: process.env.NINE_ROUTER_KEY    // Key từ dashboard
    })
  }
}
```

---

### chat/chat.constants.ts

```typescript
export const SYSTEM_PROMPT = `Bạn là trợ lý phân tích kinh doanh thông minh.

Nguyên tắc dùng tool:
- Nếu history ĐÃ CÓ data cần thiết → KHÔNG gọi tool, dùng data sẵn có
- Nếu history CHƯA CÓ data → gọi tool để lấy
- Câu hỏi không cần data (chào hỏi, giải thích...) → trả lời thẳng

Khi lập kế hoạch phải có:
1. Phân tích tình hình hiện tại (từ data thực)
2. Mục tiêu cụ thể tháng tới (con số thực)
3. Giải pháp hành động cụ thể

Trả lời bằng tiếng Việt, rõ ràng, có cấu trúc.`

export const TOOLS: any[] = [
  {
    type: "function",
    function: {
      name: "get_revenue",
      description: `Lấy doanh thu theo tháng/năm.
      Gọi khi user hỏi về doanh thu, tổng thu, revenue.
      KHÔNG gọi nếu data đã có trong conversation history.`,
      parameters: {
        type: "object",
        properties: {
          month:        { type: "number", description: "Tháng (1-12)" },
          year:         { type: "number", description: "Năm" },
          product_name: { type: "string", description: "Tên sản phẩm, bỏ trống = tất cả" }
        },
        required: ["month", "year"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_top_products",
      description: "Lấy top sản phẩm bán chạy nhất.",
      parameters: {
        type: "object",
        properties: {
          month: { type: "number" },
          year:  { type: "number" },
          limit: { type: "number", description: "Số lượng, mặc định 5" }
        },
        required: ["month", "year"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_growth",
      description: "Lấy tỷ lệ tăng trưởng so với kỳ trước.",
      parameters: {
        type: "object",
        properties: {
          month:        { type: "number" },
          year:         { type: "number" },
          product_name: { type: "string" }
        },
        required: ["month", "year"]
      }
    }
  }
]
```

---

### chat/chat.service.ts

```typescript
import { Injectable } from "@nestjs/common"
import { Response } from "express"
import { LlmService } from "../shared/llm.service"
import { HistoryService } from "../shared/history.service"
import { InternalService } from "../internal/internal.service"
import { SYSTEM_PROMPT, TOOLS } from "./chat.constants"

@Injectable()
export class ChatService {
  constructor(
    private llm: LlmService,
    private history: HistoryService,
    private internal: InternalService
  ) {}

  async chat(userId: string, message: string, model: string, res: Response) {
    const history = await this.history.getHistory(userId)
    await this.history.saveMessage(userId, "user", message)

    const messages: any[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history,
      { role: "user", content: message }
    ]

    const client = this.llm.getClient()

    res.setHeader("Content-Type", "text/event-stream")
    res.setHeader("Cache-Control", "no-cache")
    res.setHeader("Connection", "keep-alive")

    let fullReply = ""

    // Function calling loop
    while (true) {
      const response = await client.chat.completions.create({
        model,
        messages,
        tools: TOOLS,
        tool_choice: "auto",   // LLM tự quyết định
        max_tokens: 1500,
        stream: false
      })

      const choice = response.choices[0]

      // LLM trả lời thẳng
      if (choice.finish_reason === "stop") {
        const text = choice.message.content || ""
        fullReply = text
        for (const char of text) {
          res.write(`data: ${JSON.stringify({ text: char })}\n\n`)
        }
        break
      }

      // LLM muốn gọi tool
      if (choice.finish_reason === "tool_calls") {
        messages.push(choice.message)

        for (const toolCall of choice.message.tool_calls!) {
          const args = JSON.parse(toolCall.function.arguments)
          const result = await this.internal.runTool(toolCall.function.name, args)

          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: result
          })
        }
        // Loop tiếp → LLM tổng hợp → trả lời
      }
    }

    await this.history.saveMessage(userId, "assistant", fullReply)
    res.write("data: [DONE]\n\n")
    res.end()
  }
}
```

---

### chat/chat.controller.ts

```typescript
import { Controller, Post, Delete, Body, Param, Res, Get } from "@nestjs/common"
import { Response } from "express"
import { ChatService } from "./chat.service"
import { HistoryService } from "../shared/history.service"
import { AVAILABLE_MODELS } from "../shared/llm.service"

@Controller("api")
export class ChatController {
  constructor(
    private chat: ChatService,
    private history: HistoryService
  ) {}

  @Get("models")
  getModels() {
    return AVAILABLE_MODELS
  }

  @Post("chat")
  async chat(@Body() body: any, @Res() res: Response) {
    const { user_id, message, model = "free-forever" } = body
    await this.chat.chat(user_id, message, model, res)
  }

  @Delete("chat/:userId")
  async clear(@Param("userId") userId: string) {
    await this.history.clearHistory(userId)
    return { ok: true }
  }
}
```

---

### internal/internal.service.ts

```typescript
import { Injectable } from "@nestjs/common"
import axios from "axios"

const BE_URL = process.env.EXISTING_BE_URL
const headers = process.env.EXISTING_BE_TOKEN
  ? { Authorization: `Bearer ${process.env.EXISTING_BE_TOKEN}` }
  : {}

@Injectable()
export class InternalService {

  async runTool(name: string, args: any): Promise<string> {
    try {
      let res

      switch (name) {
        case "get_revenue":
          res = await axios.get(`${BE_URL}/api/revenue`, { params: args, headers })
          break
        case "get_top_products":
          res = await axios.get(`${BE_URL}/api/products/top`, { params: args, headers })
          break
        case "get_growth":
          res = await axios.get(`${BE_URL}/api/growth`, { params: args, headers })
          break
        default:
          return "Tool không tồn tại"
      }

      return JSON.stringify(res.data)

    } catch (e: any) {
      return `Lỗi gọi API: ${e.message}`
    }
  }
}
```

> **Thêm tool mới:** thêm case vào switch + thêm vào TOOLS trong `chat.constants.ts`.

---

### shared/history.service.ts

```typescript
import { Injectable } from "@nestjs/common"
import { Pool } from "pg"

@Injectable()
export class HistoryService {
  private pool = new Pool({ connectionString: process.env.DATABASE_URL })

  async getHistory(userId: string, limit = 20) {
    const res = await this.pool.query(
      `SELECT role, content FROM conversations
       WHERE user_id = $1
       ORDER BY created_at DESC LIMIT $2`,
      [userId, limit]
    )
    return res.rows.reverse()
  }

  async saveMessage(userId: string, role: string, content: string) {
    await this.pool.query(
      `INSERT INTO conversations (user_id, role, content)
       VALUES ($1, $2, $3)`,
      [userId, role, content]
    )
  }

  async clearHistory(userId: string) {
    await this.pool.query(
      "DELETE FROM conversations WHERE user_id = $1",
      [userId]
    )
  }
}
```

---

### app.module.ts

```typescript
import { Module } from "@nestjs/common"
import { ChatController } from "./chat/chat.controller"
import { ChatService } from "./chat/chat.service"
import { InternalService } from "./internal/internal.service"
import { LlmService } from "./shared/llm.service"
import { HistoryService } from "./shared/history.service"

@Module({
  controllers: [ChatController],
  providers: [ChatService, InternalService, LlmService, HistoryService]
})
export class AppModule {}
```

---

### main.ts

```typescript
import { NestFactory } from "@nestjs/core"
import { AppModule } from "./app.module"

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.enableCors()
  await app.listen(8000)
  console.log("🚀 NestJS running on port 8000")
}
bootstrap()
```

---

### Dockerfile

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json .
RUN npm install
COPY . .
RUN npm run build
CMD ["node", "dist/main"]
```

---

## DB Migration

```sql
-- Chỉ cần 1 bảng — không đụng DB của BE có sẵn
CREATE TABLE conversations (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_conversations_user ON conversations(user_id);
```

---

## Frontend

### .env.local

```bash
FASTAPI_URL=http://localhost:8000
```

### app/api/models/route.ts

```typescript
export async function GET() {
  const res = await fetch(`${process.env.FASTAPI_URL}/api/models`)
  return Response.json(await res.json())
}
```

### app/api/chat/route.ts

```typescript
export async function POST(req: Request) {
  const body = await req.json()
  const res = await fetch(`${process.env.FASTAPI_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
  return new Response(res.body, {
    headers: { "Content-Type": "text/event-stream" }
  })
}

export async function DELETE(req: Request) {
  const { userId } = await req.json()
  await fetch(`${process.env.FASTAPI_URL}/api/chat/${userId}`, {
    method: "DELETE"
  })
  return Response.json({ ok: true })
}
```

### components/ChatBox.tsx

```typescript
"use client"
import { useState, useRef, useEffect } from "react"

type Message = { role: string; content: string }
type Model = { id: string; name: string; desc: string }

const QUICK_PROMPTS = [
  "Doanh thu tháng này?",
  "Top sản phẩm bán chạy?",
  "Tăng trưởng so với tháng trước?",
  "Lập kế hoạch tháng tới"
]

export default function ChatBox({ userId }: { userId: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState("free-forever")
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch("/api/models")
      .then(r => r.json())
      .then(data => {
        setModels(data)
        if (data.length > 0) setSelectedModel(data[0].id)
      })
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function send(text?: string) {
    const msg = text || input
    if (!msg.trim() || loading) return
    setInput("")
    setLoading(true)

    setMessages(prev => [
      ...prev,
      { role: "user", content: msg },
      { role: "assistant", content: "" }
    ])

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        message: msg,
        model: selectedModel
      })
    })

    const reader = res.body!.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      for (const line of decoder.decode(value).split("\n")) {
        if (!line.startsWith("data: ")) continue
        const data = line.replace("data: ", "")
        if (data === "[DONE]") break
        const { text } = JSON.parse(data)
        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1].content += text
          return updated
        })
      }
    }
    setLoading(false)
  }

  async function clearChat() {
    await fetch("/api/chat", {
      method: "DELETE",
      body: JSON.stringify({ userId })
    })
    setMessages([])
  }

  return (
    <div className="flex flex-col h-screen max-w-3xl mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-lg font-semibold">📊 Analytics Assistant</h1>
        <div className="flex items-center gap-3">
          <select
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
            className="text-sm border rounded-xl px-3 py-2 outline-none focus:border-blue-400 bg-white"
            disabled={loading}
          >
            {models.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.desc}
              </option>
            ))}
          </select>
          {messages.length > 0 && (
            <button onClick={clearChat}
              className="text-sm text-gray-400 hover:text-red-400">
              Xóa
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-20 space-y-6">
            <p className="text-4xl">📊</p>
            <p className="text-sm">
              Đang dùng{" "}
              <span className="font-medium text-blue-500">
                {models.find(m => m.id === selectedModel)?.name}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2 max-w-md mx-auto">
              {QUICK_PROMPTS.map(q => (
                <button key={q} onClick={() => send(q)}
                  className="text-left text-sm border rounded-xl px-3 py-2 hover:bg-gray-50">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`rounded-2xl px-4 py-3 max-w-[80%] text-sm whitespace-pre-wrap
              ${m.role === "user"
                ? "bg-blue-500 text-white"
                : "bg-gray-100 text-gray-800"}`}>
              {m.content || <span className="animate-pulse">Đang phân tích...</span>}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2">
        <input
          className="flex-1 border rounded-2xl px-4 py-3 outline-none text-sm focus:border-blue-400"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Hỏi về doanh thu, doanh số..."
          disabled={loading}
        />
        <button onClick={() => send()} disabled={loading}
          className="bg-blue-500 text-white px-5 py-3 rounded-2xl disabled:opacity-50 text-sm font-medium">
          {loading ? "..." : "Gửi"}
        </button>
      </div>
    </div>
  )
}
```

---

## Checklist Deploy

```bash
# 1. Cài và start 9Router
npm install -g 9router
9router
# → Dashboard tại http://localhost:20128

# 2. Connect FREE providers trong Dashboard
# → Providers → Gemini CLI → OAuth login
# → Providers → iFlow → Connect
# → Providers → Qwen → Connect

# 3. Tạo Combo free-forever
# → Combos → Create
# → Thêm: gc/gemini-2.0-flash → if/kimi-k2-thinking → qw/qwen3-coder-plus

# 4. Lấy API key
# → Keys → Create → Copy → paste vào .env NINE_ROUTER_KEY

# 5. DB migration
psql $DATABASE_URL -f migration.sql

# 6. Start NestJS backend
docker-compose up -d backend

# 7. Start Next.js
cd frontend && npm run build && npm start
```

---

## Free providers quota

| Provider | Model | Quota | Reset |
|----------|-------|-------|-------|
| Gemini CLI | gemini-2.0-flash | 180K req/tháng | Monthly |
| iFlow | kimi-k2-thinking | Unlimited | — |
| iFlow | glm-4.7 | Unlimited | — |
| Qwen | qwen3-coder-plus | Unlimited | — |
| Kiro | (Claude free) | Unlimited | — |

---

## Fallback logic của 9Router

```
Request đến 9Router với model "free-forever"
        ↓
Thử Tier 1: gc/gemini-2.0-flash
  → OK → trả về
  → Quota hết → fallback
        ↓
Thử Tier 2: if/kimi-k2-thinking
  → OK → trả về
  → Lỗi → fallback
        ↓
Thử Tier 3: qw/qwen3-coder-plus
  → OK → trả về

→ Không bao giờ bị dừng ✓
```

---

## Chi phí

| Layer | Technology | Chi phí |
|-------|-----------|---------|
| Frontend | Next.js + Tailwind + shadcn | Free |
| Backend | NestJS + pg + axios | Free |
| AI Router | 9Router (open source) | Free |
| LLM | Gemini + iFlow + Qwen (free tier) | **$0** |
| DB | PostgreSQL (conversations) | Sẵn có |
| **Tổng** | | **~$0/tháng** |

---

## Full Flow

```
User chọn model + nhắn tin
        ↓
Next.js gửi { user_id, message, model }
        ↓
NestJS lấy history từ PostgreSQL
        ↓
Build messages: system + history + câu hỏi mới
        ↓
OpenAI SDK + TOOLS → 9Router :20128
        ↓
9Router smart fallback:
  Gemini CLI → iFlow → Qwen (tự động)
        ↓
LLM quyết định:
  ├── Có data trong history → trả lời thẳng
  ├── Cần data → gọi tool
  │   → axios GET → BE REST API có sẵn
  │   → BE trả JSON → LLM tổng hợp → trả lời
  └── Không cần data → trả lời thẳng
        ↓
Streaming response về Next.js
        ↓
Lưu conversation → hiện chữ dần như ChatGPT ✓
```

---

## Tham khảo

- 9Router: https://github.com/decolua/9router
- 9Router Dashboard: http://localhost:20128/dashboard
- OpenAI Function Calling: https://platform.openai.com/docs/guides/function-calling
- NestJS: https://nestjs.com
