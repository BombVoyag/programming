import { defineError } from '../../error.types.js';

export const trainsScheduleDomainErrors = {
    INVALID_TRAIN_SELECTION: defineError({
        type: 'VALIDATION_ERROR',
        message: 'Укажите поезд одним способом: trainId или train',
    }),
    INVALID_SCHEDULED_STOP: defineError<{
        sequence: number;
        field: 'sequence' | 'stationId' | 'arrivalAt' | 'departureAt';
        reason: string;
    }>({
        type: 'VALIDATION_ERROR',
        message: 'Некорректные данные остановки рейса',
        exposeDetails: true,
    }),
    INVALID_TRAIN_RUN: defineError<{
        field: 'id' | 'trainId' | 'stops';
        reason: string;
        sequence?: number;
    }>({
        type: 'VALIDATION_ERROR',
        message: 'Некорректные данные рейса',
        exposeDetails: true,
    }),
};
