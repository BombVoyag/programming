import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Подключает Swagger по адресу `/docs` и строит OpenAPI-документ при первом обращении. */
export function configureSwagger(app: INestApplication): void {
    const config = new DocumentBuilder()
        .setTitle('Programming API')
        .setDescription('HTTP API для проекта Programming')
        .setVersion('0.0.1')
        .build();

    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
}
