import { defineError } from '../../error.types.js';

export const stationsApplicationErrors = {
    STATION_NOT_FOUND: defineError<{ id: string }>({
        type: 'NOT_FOUND',
        message: 'Станция не найдена',
        exposeDetails: true,
    }),
    STATION_IN_USE: defineError<{ id: string }>({
        type: 'CONFLICT',
        message: 'Станция используется в рейсах. Сначала уберите её из маршрутов.',
        exposeDetails: true,
    }),
    DUPLICATE_CODE: defineError({
        type: 'CONFLICT',
        message: 'Станция с таким кодом уже существует',
    }),
    DUPLICATE_NAME_WITHOUT_CODE: defineError({
        type: 'CONFLICT',
        message: 'Станция с таким названием без кода уже существует',
    }),
};
