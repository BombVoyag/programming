import { defineError } from '../../error.types.js';

export const trainsApplicationErrors = {
    TRAIN_NOT_FOUND: defineError<{ id?: string; number?: string }>({
        type: 'NOT_FOUND',
        message: 'Поезд не найден',
        exposeDetails: true,
    }),
    TRAIN_IN_USE: defineError<{ id: string }>({
        type: 'CONFLICT',
        message: 'У поезда есть рейсы. Сначала переназначьте или удалите их.',
        exposeDetails: true,
    }),
    DUPLICATE_TRAIN_NUMBER: defineError({
        type: 'CONFLICT',
        message: 'Поезд с таким номером уже существует',
    }),
};
