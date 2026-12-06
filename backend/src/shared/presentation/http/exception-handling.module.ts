import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { LayeredErrorFilter } from './filters/layered-error.filter.js';

@Module({
    providers: [{ provide: APP_FILTER, useClass: LayeredErrorFilter }],
})
export class ExceptionHandlingModule {}
