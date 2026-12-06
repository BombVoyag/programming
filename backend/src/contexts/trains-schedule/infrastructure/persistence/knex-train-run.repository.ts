import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import { getKnexExecutor } from '@/shared/infrastructure/database/knex-transaction-context.js';
import { substringPattern } from '@/shared/infrastructure/database/substring-pattern.js';
import { KNEX_CONNECTION } from '@/shared/tokens.js';
import type { TrainRunRepository } from '../../application/ports/repositories/train-run-repository.port.js';
import type {
    ListTrainRunsQuery,
    TrainRunDetails,
    TrainRunPage,
    TrainRunSortField,
    TrainRunStopDetails,
} from '../../application/train-run.types.js';
import { scheduleDate, scheduleOffset } from '../../domain/schedule-time.js';

const runsTable = 'train_runs';
const stopsTable = 'train_run_stops';
const stationsTable = 'stations';
const trainsTable = 'trains';
const runColumns = [
    `${runsTable}.id`,
    `${runsTable}.train_id`,
    `${trainsTable}.number as train_number`,
    `${trainsTable}.name as train_name`,
];
const trainSortColumns = {
    trainNumber: `${trainsTable}.number`,
    trainName: `${trainsTable}.name`,
} as const;
const readSnapshot = {
    isolationLevel: 'repeatable read',
    readOnly: true,
} satisfies Knex.TransactionConfig;

interface TrainRunRow {
    id: string;
    train_id: string;
    train_number: string;
    train_name: string | null;
}

interface TrainRunStopRow {
    train_run_id: string;
    sequence: string | number;
    station_id: string;
    station_name: string;
    station_code: string | null;
    arrival_at: string | null;
    departure_at: string | null;
}

@Injectable()
export class KnexTrainRunRepository implements TrainRunRepository {
    constructor(@Inject(KNEX_CONNECTION) private readonly connection: Knex) {}

    /** Записывает рейс и все его остановки в переданной транзакции. */
    async insert(run: TrainRunDetails, context: TransactionContext): Promise<void> {
        const db = getKnexExecutor(this.connection, context);
        await db(runsTable).insert({ id: run.id, train_id: run.train.id });
        await db(stopsTable).insert(stopValues(run));
    }

    /** Обновляет данные рейса и заменяет весь список остановок в той же транзакции. */
    async replace(run: TrainRunDetails, context: TransactionContext): Promise<void> {
        const db = getKnexExecutor(this.connection, context);
        await db(runsTable).where('id', run.id).update({ train_id: run.train.id });
        await db(stopsTable).where('train_run_id', run.id).delete();
        await db(stopsTable).insert(stopValues(run));
    }

    /** Удаляет рейс в переданной транзакции, полагаясь на каскадное удаление его остановок. */
    async delete(id: string, context: TransactionContext): Promise<void> {
        const db = getKnexExecutor(this.connection, context);
        await db(runsTable).where('id', id).delete();
    }

    /** Читает ID поезда из записи рейса для последующей блокировки расписания. */
    async findTrainId(id: string, context: TransactionContext): Promise<string | undefined> {
        const db = getKnexExecutor(this.connection, context);
        const row = await db<Pick<TrainRunRow, 'train_id'>>(runsTable)
            .where('id', id)
            .first('train_id');
        return row?.train_id;
    }

    /** Читает рейсы в порядке отправления из переданной транзакции или отдельного снимка. */
    findForTrain(trainId: string, context?: TransactionContext): Promise<TrainRunDetails[]> {
        /** Собирает рейсы и остановки с помощью одного объекта транзакции. */
        const read = async (db: Knex) => {
            const rows = await runQuery(db)
                .where(`${runsTable}.train_id`, trainId)
                .orderBy(endpointTime(db, 'departure_at'))
                .orderBy(`${runsTable}.id`)
                .select<TrainRunRow[]>(runColumns);
            return readRunDetails(db, rows);
        };
        return context
            ? read(getKnexExecutor(this.connection, context))
            : this.connection.transaction(read, readSnapshot);
    }

    /** Читает данные рейса и его остановок из одного снимка базы. */
    findById(id: string): Promise<TrainRunDetails | undefined> {
        return this.connection.transaction(async (db) => {
            const rows = await runQuery(db)
                .where(`${runsTable}.id`, id)
                .select<TrainRunRow[]>(runColumns);
            const [run] = await readRunDetails(db, rows);
            return run;
        }, readSnapshot);
    }

    /**
     * Считает совпадения и читает страницу с остановками из одного снимка базы.
     * UUID рейса задаёт стабильный порядок при одинаковых значениях поля сортировки.
     */
    findPage(filters: ListTrainRunsQuery): Promise<TrainRunPage> {
        return this.connection.transaction(async (db) => {
            const query = filterRuns(db, filters);
            const count = await query.clone().count<{ total: string }[]>({ total: '*' }).first();
            const rows = await query
                .select<TrainRunRow[]>(runColumns)
                .orderBy(
                    sortColumn(db, filters.sortBy ?? 'departureAt'),
                    filters.sortDirection ?? 'asc',
                    'last',
                )
                .orderBy(`${runsTable}.id`, 'asc')
                .offset((filters.page - 1) * filters.limit)
                .limit(filters.limit);

            return {
                items: await readRunDetails(db, rows),
                page: filters.page,
                limit: filters.limit,
                total: Number(count?.total ?? 0),
            };
        }, readSnapshot);
    }
}

/** Готовит записи остановок, в которых хранится время отправления и прибытия. */
function stopValues(run: TrainRunDetails) {
    return run.stops.map((stop) => ({
        train_run_id: run.id,
        sequence: stop.sequence,
        station_id: stop.station.id,
        arrival_at: stop.arrivalAt,
        departure_at: stop.departureAt,
    }));
}

/** Присоединяет справочник поездов для чтения, поиска и сортировки рейсов. */
function runQuery(db: Knex) {
    return db<TrainRunRow>(runsTable).join(
        trainsTable,
        `${trainsTable}.id`,
        `${runsTable}.train_id`,
    );
}

/**
 * При поиске по станции и дате прибытия требует их совпадения на одной остановке.
 * Если станция прибытия опущена, сравнивает дату с датой конечной остановки рейса.
 */
function filterRuns(db: Knex, filters: ListTrainRunsQuery) {
    const query = runQuery(db);
    if (filters.search) {
        const pattern = substringPattern(filters.search);
        query.where(function () {
            this.whereILike(`${trainsTable}.name`, pattern).orWhereILike(
                `${trainsTable}.number`,
                pattern,
            );
        });
    }

    const textFilters = {
        [`${trainsTable}.name`]: filters.trainName,
        [`${trainsTable}.number`]: filters.trainNumber,
    };
    for (const [column, value] of Object.entries(textFilters)) {
        if (value) {
            query.whereILike(column, substringPattern(value));
        }
    }
    if (filters.origin) {
        query.whereRaw('(?) ILIKE ?', [
            endpointStationName(db, 'asc'),
            substringPattern(filters.origin),
        ]);
    }
    if (filters.destination) {
        query.whereRaw('(?) ILIKE ?', [
            endpointStationName(db, 'desc'),
            substringPattern(filters.destination),
        ]);
    }

    if (filters.departureDate) {
        query.whereRaw('? = ?::date', [
            calendarDate(db, endpointTime(db, 'departure_at')),
            filters.departureDate,
        ]);
    }
    if (filters.arrivalStation) {
        const matchingStop = db(stopsTable)
            .join(stationsTable, `${stationsTable}.id`, `${stopsTable}.station_id`)
            .select(`${stopsTable}.train_run_id`)
            .whereRaw('?? = ??', [`${stopsTable}.train_run_id`, `${runsTable}.id`])
            .whereNotNull('arrival_at')
            .whereILike(`${stationsTable}.name`, substringPattern(filters.arrivalStation));
        if (filters.arrivalDate) {
            matchingStop.whereRaw('? = ?::date', [
                calendarDate(db, db.raw('??::timestamptz', [`${stopsTable}.arrival_at`])),
                filters.arrivalDate,
            ]);
        }
        query.whereExists(matchingStop);
    } else if (filters.arrivalDate) {
        query.whereRaw('? = ?::date', [
            calendarDate(db, endpointTime(db, 'arrival_at')),
            filters.arrivalDate,
        ]);
    }
    return query;
}

/**
 * Выбирает выражение сортировки по времени, данным поезда или названию крайней станции.
 * Для сортировки по времени берёт точный момент с соответствующего конца маршрута.
 */
function sortColumn(db: Knex, field: TrainRunSortField) {
    if (field === 'origin' || field === 'destination') {
        const direction = field === 'origin' ? 'asc' : 'desc';
        return db.raw('lower((?))', [endpointStationName(db, direction)]);
    }
    if (field === 'departureAt') return endpointTime(db, 'departure_at');
    if (field === 'arrivalAt') return endpointTime(db, 'arrival_at');
    return db.raw('lower(??)', [trainSortColumns[field]]);
}

/** Находит название первой или последней станции по направлению сортировки номеров остановок. */
function endpointStationName(db: Knex, direction: 'asc' | 'desc') {
    return endpointStop(db, direction)
        .join(stationsTable, `${stationsTable}.id`, `${stopsTable}.station_id`)
        .select(`${stationsTable}.name`);
}

/** Выбирает время отправления первой остановки или прибытия последней. */
function endpointTime(db: Knex, column: 'departure_at' | 'arrival_at'): Knex.Raw {
    const direction = column === 'departure_at' ? 'asc' : 'desc';
    const stop = endpointStop(db, direction).select(`${stopsTable}.${column}`);
    return db.raw('(?)::timestamptz', [stop]);
}

/** Находит крайнюю остановку текущего рейса по её порядковому номеру. */
function endpointStop(db: Knex, direction: 'asc' | 'desc') {
    return db(stopsTable)
        .whereRaw('?? = ??', [`${stopsTable}.train_run_id`, `${runsTable}.id`])
        .orderBy(`${stopsTable}.sequence`, direction)
        .limit(1);
}

/** Вычисляет московскую календарную дату из времени остановки при фильтрации. */
function calendarDate(db: Knex, timestamp: Knex.Raw): Knex.Raw {
    return db.raw('(? AT TIME ZONE ?::interval)::date', [timestamp, scheduleOffset]);
}

/** Читает остановки выбранных рейсов одним запросом и собирает маршруты в порядке остановок. */
async function readRunDetails(db: Knex, runs: TrainRunRow[]): Promise<TrainRunDetails[]> {
    if (runs.length === 0) {
        return [];
    }

    const stops = await db<TrainRunStopRow>(stopsTable)
        .join(stationsTable, `${stationsTable}.id`, `${stopsTable}.station_id`)
        .select<TrainRunStopRow[]>(
            `${stopsTable}.train_run_id`,
            `${stopsTable}.sequence`,
            `${stopsTable}.station_id`,
            `${stopsTable}.arrival_at`,
            `${stopsTable}.departure_at`,
            `${stationsTable}.name as station_name`,
            `${stationsTable}.code as station_code`,
        )
        .whereIn(
            'train_run_id',
            runs.map((run) => run.id),
        )
        .orderBy('sequence', 'asc');
    const stopsByRun = new Map<string, TrainRunStopDetails[]>();
    for (const stop of stops) {
        const runStops = stopsByRun.get(stop.train_run_id) ?? [];
        runStops.push({
            sequence: Number(stop.sequence),
            station: {
                id: stop.station_id,
                name: stop.station_name,
                code: stop.station_code ?? undefined,
            },
            arrivalAt: stop.arrival_at,
            departureAt: stop.departure_at,
        });
        stopsByRun.set(stop.train_run_id, runStops);
    }

    return runs.map((run) => {
        const stops = stopsByRun.get(run.id) ?? [];
        const departureAt = stops[0]?.departureAt;
        const arrivalAt = stops.at(-1)?.arrivalAt;
        if (!departureAt || !arrivalAt) throw new Error('Stored run is missing its endpoints');
        return {
            id: run.id,
            train: {
                id: run.train_id,
                number: run.train_number,
                name: run.train_name ?? undefined,
            },
            departureDate: scheduleDate(departureAt),
            arrivalDate: scheduleDate(arrivalAt),
            stops,
        };
    });
}
