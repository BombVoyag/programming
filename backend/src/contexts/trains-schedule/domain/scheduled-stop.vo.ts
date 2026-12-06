import { domainErrors } from '@/shared/layered-errors/catalogs/domain/index.js';
import { scheduleOffset } from './schedule-time.js';

const errors = domainErrors['trains-schedule'];
const timestampPattern =
    /^(?!0000)\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):\d{2}(?::\d{2}(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/;

type StopTimeField = 'arrivalAt' | 'departureAt';

export interface ScheduledStopProps {
    readonly sequence: number;
    readonly stationId: string;
    readonly arrivalAt?: string | null;
    readonly departureAt?: string | null;
}

export class ScheduledStop {
    readonly sequence: number;
    readonly stationId: string;
    readonly arrivalAt: string | null;
    readonly departureAt: string | null;

    /**
     * Проверяет номер остановки и станцию, требует время прибытия или отправления.
     * Если переданы оба времени, отправление может совпадать с прибытием или быть позже него.
     */
    constructor(props: ScheduledStopProps) {
        const { sequence, stationId } = props;
        if (!Number.isSafeInteger(sequence) || sequence < 0) {
            throw invalidStop(
                sequence,
                'sequence',
                'Порядковый номер должен быть целым и неотрицательным',
            );
        }
        if (!stationId.trim()) {
            throw invalidStop(sequence, 'stationId', 'Укажите станцию');
        }

        const arrivalAt = readTimestamp(props.arrivalAt ?? null, 'arrivalAt', sequence);
        const departureAt = readTimestamp(props.departureAt ?? null, 'departureAt', sequence);
        if (arrivalAt === null && departureAt === null) {
            throw invalidStop(sequence, 'arrivalAt', 'Укажите время прибытия или отправления');
        }

        if (
            arrivalAt !== null &&
            departureAt !== null &&
            Date.parse(departureAt) < Date.parse(arrivalAt)
        ) {
            throw invalidStop(
                sequence,
                'departureAt',
                'Отправление должно быть не раньше прибытия',
            );
        }

        this.sequence = sequence;
        this.stationId = stationId;
        this.arrivalAt = arrivalAt;
        this.departureAt = departureAt;
        Object.freeze(this);
    }

    /** Требует указанное время, когда оно обязательно для положения остановки в маршруте. */
    requireTime(field: StopTimeField): string {
        const time = this[field];
        if (time === null) {
            throw invalidStop(this.sequence, field, 'Для этой остановки требуется время');
        }
        return time;
    }
}

/**
 * Проверяет календарную дату и формат времени ISO 8601.
 * Если смещение опущено, подставляет UTC+03:00 для московского времени.
 */
function readTimestamp(
    value: string | null,
    field: StopTimeField,
    sequence: number,
): string | null {
    if (value === null) {
        return null;
    }
    const match = timestampPattern.exec(value);
    if (match) {
        const timestamp = match[1] ? value : `${value}${scheduleOffset}`;
        const date = value.slice(0, 10);
        if (
            Number.isFinite(Date.parse(timestamp)) &&
            new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date
        ) {
            return timestamp;
        }
    }
    throw invalidStop(sequence, field, 'Укажите дату и время в формате ISO 8601');
}

/** Формирует доменную ошибку с номером остановки, полем и причиной для исправления. */
function invalidStop(
    sequence: number,
    field: StopTimeField | 'sequence' | 'stationId',
    reason: string,
) {
    return errors.INVALID_SCHEDULED_STOP({ details: { sequence, field, reason } });
}
