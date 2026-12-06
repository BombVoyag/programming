import { defineError } from '../../error.types.js';

export const trainsScheduleApplicationErrors = {
    RUN_NOT_FOUND: defineError<{ id: string }>({
        type: 'NOT_FOUND',
        message: 'Рейс не найден',
        exposeDetails: true,
    }),
    RUN_CHANGED: defineError<{ id: string }>({
        type: 'CONFLICT',
        message: 'Рейс изменился. Обновите расписание и повторите действие.',
        exposeDetails: true,
    }),
    TRAIN_TIME_OVERLAP: defineError<{ trainId: string; conflictingRunId: string }>({
        type: 'CONFLICT',
        message: 'Этот поезд уже занят другим рейсом в указанное время',
        exposeDetails: true,
    }),
    TRAIN_LOCATION_MISMATCH: defineError<{
        trainId: string;
        conflictingRunId: string;
        expectedStationId: string;
        reason: string;
    }>({
        type: 'CONFLICT',
        message: 'Маршрут рейса не стыкуется с графиком поезда',
        exposeDetails: true,
    }),
    RUN_REMOVAL_GAP: defineError<{ previousRunId: string; nextRunId: string; reason: string }>({
        type: 'CONFLICT',
        message: 'Изменение разрывает график поезда',
        exposeDetails: true,
    }),
};
