const monthNames = [
    'янв',
    'фев',
    'мар',
    'апр',
    'мая',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
];

const scheduleOffsetMs = 3 * 60 * 60 * 1000;

/** Превращает календарную дату из формата YYYY-MM-DD в подпись для табло. */
export function shortDate(value: string): string {
    const [, month, day] = value.split('-');
    return `${Number(day)} ${monthNames[Number(month) - 1]}`;
}

/** Переводит момент времени в московскую дату и время для поля datetime-local. */
export function localScheduleTime(timestamp: string): string {
    return new Date(Date.parse(timestamp) + scheduleOffsetMs).toISOString().slice(0, -1);
}

/** Возвращает подпись московской даты и время с точностью до минут. */
export function formatScheduleTime(timestamp: string) {
    const [date, time] = localScheduleTime(timestamp).split('T');
    return { date: shortDate(date), time: time.slice(0, 5) };
}

/** Считает время в пути между фактическими моментами с округлением вниз до минуты. */
export function travelTime(departure: string | null, arrival: string | null): string {
    if (!departure || !arrival) return '—';

    const minutes = Math.floor((Date.parse(arrival) - Date.parse(departure)) / 60000);
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours} ч ${minutes % 60} мин` : `${minutes} мин`;
}
