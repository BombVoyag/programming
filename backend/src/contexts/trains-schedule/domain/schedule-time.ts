export const scheduleOffset = '+03:00';

const scheduleOffsetMs = 3 * 60 * 60 * 1000;

/** Возвращает календарную дату расписания по фиксированному смещению UTC+03:00. */
export function scheduleDate(timestamp: string): string {
    return new Date(Date.parse(timestamp) + scheduleOffsetMs).toISOString().split('T')[0];
}
