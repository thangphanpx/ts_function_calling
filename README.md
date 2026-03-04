# 🤖 Analytics Chatbot - AI Function Calling với Gemini

Chatbot AI phân tích dữ liệu kinh doanh, sử dụng **Gemini Function Calling** để gọi API từ **NestJS** và trả lời các câu hỏi về doanh số, doanh thu, tăng trưởng, từ đó **lập kế hoạch phát triển sản phẩm**.

## 🌟 Tính năng chính

- ✅ **Multi-turn conversation**: Nhớ ngữ cảnh từ các câu hỏi trước  
- ✅ **Function Calling**: Tự động gọi API NestJS để lấy dữ liệu thực  
- ✅ **Tiết kiệm token**: Dùng `gemini-1.5-flash` (free tier cao hơn) + giới hạn history  
- ✅ **Context-aware planning**: Dựa vào dữ liệu đã hỏi để lập kế hoạch  
- ✅ **Parallel function calls**: Gọi nhiều API cùng lúc để giảm latency  
- ✅ **Fallback mock data**: Chạy được ngay cả khi NestJS chưa sẵn sàng  

## 🏗️ Kiến trúc

```
User → CLI Interface
         ↓
    AnalyticsChatbot (chatbot.ts)
         ↓
    Gemini AI (Function Calling)
         ↓
    API Functions (api-functions.ts)
         ↓
    NestJS API (localhost:3000)
         ↓
    Database (MySQL/PostgreSQL/...)
```

### Flow xử lý multi-turn:

```
[Câu 1] "Doanh số ABC?" → Gemini calls getSalesData() → trả lời
[Câu 2] "Doanh thu Q1?"  → Gemini calls getRevenueData() → trả lời  
[Câu 3] "Tăng trưởng?"   → Gemini calls getGrowthMetrics() → trả lời
[Câu 4] "Lập kế hoạch"   → Gemini có context từ 3 câu trên → generateProductPlan() → kế hoạch chi tiết ✅
```

## 🚀 Setup nhanh

### 1. Cài dependencies

```bash
npm install
```

### 2. Cấu hình API key

```bash
# Copy file .env.example thành .env
copy .env.example .env
```

Mở file `.env` và điền:
```env
GEMINI_API_KEY=your_key_here  # Lấy tại https://aistudio.google.com/apikey
NESTJS_API_BASE_URL=http://localhost:3001/api
```

### 3. Khởi động NestJS API (Terminal 1)

```bash
cd nestjs-api
npm install    # Chỉ cần lần đầu
npm run dev    # Chạy trên port 3001
```

Sẽ thấy:
```
🚀 Analytics API đang chạy tại: http://localhost:3001/api
📊 Các endpoints:
   GET  http://localhost:3001/api/analytics/sales
   ...
```

### 4. Khởi động Chatbot (Terminal 2)

```bash
npm run chat   # Interactive chat
# hoặc
npm run demo   # Chạy demo tự động
```

## 📁 Cấu trúc Project

```
ts_function_calling/
├── src/
│   ├── index.ts               # Entry point
│   ├── types.ts               # Type definitions
│   ├── chatbot.ts             # Core chatbot engine ⭐
│   ├── function-declarations.ts  # Gemini function schemas ⭐
│   ├── api-functions.ts       # NestJS API calls + mock data
│   ├── cli.ts                 # Interactive CLI interface
│   ├── demo.ts                # Demo script
│   ├── test-api.ts            # API test script
│   └── nestjs-reference.ts    # NestJS implementation guide
├── .env                       # Config (gitignored)
├── .env.example               # Config template
├── package.json
└── tsconfig.json
```

## 🔌 NestJS API Endpoints cần implement

| Method | Path | Mô tả |
|--------|------|--------|
| GET | `/api/analytics/sales` | Dữ liệu doanh số |
| GET | `/api/analytics/revenue` | Dữ liệu doanh thu |
| GET | `/api/analytics/growth` | Chỉ số tăng trưởng |
| GET | `/api/analytics/top-products` | Top sản phẩm |
| POST | `/api/analytics/product-plan` | Tạo kế hoạch |
| GET | `/api/analytics/compare` | So sánh sản phẩm |

Xem `src/nestjs-reference.ts` để biết cách implement chi tiết.

## 💡 Câu hỏi mẫu trong chat

```
Doanh số sản phẩm ABC trong 3 tháng gần nhất?
Doanh thu tổng thể Q1/2025 so với cùng kỳ năm ngoái?
Tốc độ tăng trưởng của ABC đang ở mức nào?
Top 5 sản phẩm bán chạy nhất tháng này?
So sánh doanh thu ABC vs XYZ trong Q1?
Dựa vào dữ liệu trên, lập kế hoạch phát triển ABC tháng tới
```

## ⚡ Cách tiết kiệm token (giống Antigravity IDE)

| Chiến lược | Cách implement |
|-----------|----------------|
| Model nhỏ hơn | `gemini-1.5-flash` thay vì `gemini-1.5-pro` |
| Giới hạn history | `MAX_HISTORY_MESSAGES=20` trong `.env` |
| Không gửi data thừa | Function chỉ trả về fields cần thiết |
| Parallel API calls | Gọi nhiều functions cùng lúc với `Promise.all` |
| System prompt cô đọng | Prompt ngắn gọn, không dài dòng |

## 🛠️ Lệnh đặc biệt trong chat

| Lệnh | Mô tả |
|------|--------|
| `/reset` | Bắt đầu cuộc hội thoại mới |
| `/history` | Xem lịch sử trò chuyện |
| `/context` | Xem thống kê context hiện tại |
| `/exit` | Thoát chương trình |
