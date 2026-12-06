import { defineError } from '../../error.types.js';

export const stationsDomainErrors = {
    INVALID_STATION: defineError<{ field: 'id' | 'name' }>({
        type: 'VALIDATION_ERROR',
        message: 'Некорректные данные станции',
        exposeDetails: true,
    }),
};
