import { Catch, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { LayeredError } from '../../../layered-errors/index.js';
import type { ErrorDetails } from '../../../layered-errors/index.js';
import { toHttpError } from '../mappers/http-error-mapper.js';

@Catch(LayeredError)
export class LayeredErrorFilter implements ExceptionFilter {
    private readonly logger = new Logger(LayeredErrorFilter.name);

    constructor(private readonly adapterHost: HttpAdapterHost) {}

    /** Записывает код и стек при ошибках с HTTP-статусом 5xx и отправляет преобразованный ответ. */
    catch(error: LayeredError<string, ErrorDetails | undefined>, host: ArgumentsHost): void {
        const { status, body } = toHttpError(error);
        if (status >= 500) {
            const code =
                error.boundedContext === undefined
                    ? `${error.layer} ${error.code}`
                    : error.qualifiedCode;
            this.logger.error(code, error.stack);
        }

        const response = host.switchToHttp().getResponse<unknown>();
        this.adapterHost.httpAdapter.reply(response, body, status);
    }
}
