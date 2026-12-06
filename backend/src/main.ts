import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureSwagger } from './configuration/configure-swagger.js';

/**
 * Запускает HTTP-сервер Nest на порту `PORT` или 3000 и включает обработчики завершения.
 * Документация Swagger доступна вне окружения `production`.
 */
async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    if (process.env.NODE_ENV !== 'production') {
        configureSwagger(app);
    }

    app.enableShutdownHooks();
    await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
