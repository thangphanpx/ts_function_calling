import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, {
        logger: ['log', 'warn', 'error'],
    });

    // Cho phép CORS để chatbot gọi được
    app.enableCors({ origin: '*' });

    // Prefix /api cho tất cả routes
    app.setGlobalPrefix('api');

    const port = process.env.PORT || 3000;
    await app.listen(port);
    console.log(`\n🚀 Analytics API đang chạy tại: http://localhost:${port}/api`);
    console.log(`📊 Các endpoints:`);
    console.log(`   GET  http://localhost:${port}/api/analytics/sales`);
    console.log(`   GET  http://localhost:${port}/api/analytics/revenue`);
    console.log(`   GET  http://localhost:${port}/api/analytics/growth`);
    console.log(`   GET  http://localhost:${port}/api/analytics/top-products`);
    console.log(`   POST http://localhost:${port}/api/analytics/product-plan`);
    console.log(`   GET  http://localhost:${port}/api/analytics/compare`);
    console.log(`   GET  http://localhost:${port}/api/health`);
    console.log('');
}

bootstrap();
