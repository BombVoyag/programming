import { domainErrors } from '@/shared/layered-errors/catalogs/domain/index.js';
import { scheduleDate } from './schedule-time.js';
import type { ScheduledStop } from './scheduled-stop.vo.js';

const errors = domainErrors['trains-schedule'];

export interface TrainRunProps {
    readonly id: string;
    readonly trainId: string;
    readonly stops: readonly ScheduledStop[];
}

export class TrainRun {
    readonly id: string;
    readonly trainId: string;
    readonly departureDate: string;
    readonly arrivalDate: string;
    readonly stops: readonly ScheduledStop[];

    /** Проверяет порядок остановок и вычисляет даты отправления и прибытия по краям маршрута. */
    constructor(props: TrainRunProps) {
        if (!props.id.trim()) {
            throw errors.INVALID_TRAIN_RUN({ details: { field: 'id', reason: 'Укажите рейс' } });
        }
        if (!props.trainId.trim()) {
            throw errors.INVALID_TRAIN_RUN({
                details: { field: 'trainId', reason: 'Укажите поезд' },
            });
        }

        const { stops } = props;
        if (stops.length < 2) {
            throw errors.INVALID_TRAIN_RUN({
                details: { field: 'stops', reason: 'Рейс должен содержать минимум две остановки' },
            });
        }
        for (let index = 1; index < stops.length; index += 1) {
            validateConsecutiveStops(stops[index - 1], stops[index]);
        }

        const departure = stops[0].requireTime('departureAt');
        const arrival = stops[stops.length - 1].requireTime('arrivalAt');
        if (Date.parse(arrival) <= Date.parse(departure)) {
            throw errors.INVALID_TRAIN_RUN({
                details: { field: 'stops', reason: 'Прибытие рейса должно быть позже отправления' },
            });
        }

        this.id = props.id;
        this.trainId = props.trainId;
        this.departureDate = scheduleDate(departure);
        this.arrivalDate = scheduleDate(arrival);
        this.stops = Object.freeze([...stops]);
    }
}

/** Проверяет возрастание номеров и хронологию движения между двумя остановками. */
function validateConsecutiveStops(previous: ScheduledStop, next: ScheduledStop): void {
    if (next.sequence <= previous.sequence) {
        throw errors.INVALID_TRAIN_RUN({
            details: {
                field: 'stops',
                sequence: next.sequence,
                reason: 'Порядковые номера остановок должны возрастать',
            },
        });
    }

    const departureAt = previous.requireTime('departureAt');
    const arrivalAt = next.requireTime('arrivalAt');
    if (Date.parse(arrivalAt) < Date.parse(departureAt)) {
        throw errors.INVALID_TRAIN_RUN({
            details: {
                field: 'stops',
                sequence: next.sequence,
                reason: 'Прибытие должно быть не раньше отправления с предыдущей станции',
            },
        });
    }
}
