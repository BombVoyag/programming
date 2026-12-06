import { defineError } from '../../error.types.js';

export const trainsDomainErrors = {
    INVALID_TRAIN: defineError<{ field: 'id' | 'number' }>({
        type: 'VALIDATION_ERROR',
        message: 'Некорректные данные поезда',
        exposeDetails: true,
    }),
};
