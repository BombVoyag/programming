import { defineError } from '../../error.types.js';

export const databaseInfrastructureErrors = {
    DATABASE_UNAVAILABLE: defineError<{ datasource: string; operation: string }>({
        type: 'TECHNICAL_ERROR',
        message: 'Не удалось подключиться к базе данных',
        retryable: true,
    }),
};
