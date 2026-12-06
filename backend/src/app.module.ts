import { Module } from '@nestjs/common';
import { ContextModule } from '@/contexts/context.module.js';
import { DatabaseModule } from '@/shared/infrastructure/database/database.module.js';
import { ExceptionHandlingModule } from '@/shared/presentation/http/exception-handling.module.js';

@Module({
    imports: [DatabaseModule, ExceptionHandlingModule, ContextModule],
})
export class AppModule {}
