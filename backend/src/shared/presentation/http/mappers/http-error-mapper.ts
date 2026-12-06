import { HttpStatus } from '@nestjs/common';
import type { ErrorDetails, ErrorType, LayeredError } from '../../../layered-errors/index.js';

const statusByType = {
    VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
    BUSINESS_RULE_VIOLATION: HttpStatus.UNPROCESSABLE_ENTITY,
    NOT_FOUND: HttpStatus.NOT_FOUND,
    CONFLICT: HttpStatus.CONFLICT,
    AUTHENTICATION_ERROR: HttpStatus.UNAUTHORIZED,
    AUTHORIZATION_ERROR: HttpStatus.FORBIDDEN,
    TECHNICAL_ERROR: HttpStatus.SERVICE_UNAVAILABLE,
    UNEXPECTED_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
} satisfies Record<ErrorType, HttpStatus>;

const internalErrors: Partial<Record<HttpStatus, { code: string; message: string }>> = {
    [HttpStatus.INTERNAL_SERVER_ERROR]: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
    },
    [HttpStatus.SERVICE_UNAVAILABLE]: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service temporarily unavailable',
    },
};

/**
 * Преобразует ошибку слоя в HTTP-статус и тело ответа по её типу.
 * Для ответов 500 и 503 подставляет общие коды и сообщения и скрывает детали.
 */
export function toHttpError(error: LayeredError<string, ErrorDetails | undefined>) {
    const mappedStatus = statusByType[error.type];
    const status =
        error.layer === 'INFRASTRUCTURE' && mappedStatus < 500
            ? HttpStatus.INTERNAL_SERVER_ERROR
            : mappedStatus;
    const internalError = internalErrors[status];

    return {
        status,
        body: {
            success: false,
            error: {
                code: internalError?.code ?? error.qualifiedCode,
                message: internalError?.message ?? error.message,
                retryable: error.retryable,
                timestamp: error.timestamp.toISOString(),
                ...(!internalError && error.exposeDetails && error.details
                    ? { details: error.details }
                    : {}),
            },
        },
    };
}
