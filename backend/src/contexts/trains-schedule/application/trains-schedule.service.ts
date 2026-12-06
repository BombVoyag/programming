import { randomUUID } from 'node:crypto';
import type { StationsService } from '@/contexts/stations/application/stations.service.js';
import type { StationProps } from '@/contexts/stations/domain/station.entity.js';
import type { TrainsService } from '@/contexts/trains/application/trains.service.js';
import type { TrainProps } from '@/contexts/trains/domain/train.entity.js';
import type { Transaction } from '@/shared/application/ports/services/transaction/transaction.port.js';
import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import { applicationErrors } from '@/shared/layered-errors/catalogs/application/index.js';
import { domainErrors } from '@/shared/layered-errors/catalogs/domain/index.js';
import { ScheduledStop } from '../domain/scheduled-stop.vo.js';
import { TrainRun } from '../domain/train-run.aggregate.js';
import {
    assignmentConflict,
    separationAfterRemoval,
    timelineIssues,
} from '../domain/train-timeline.js';
import type { TrainAssignment } from '../domain/train-timeline.js';
import type { TrainRunRepository } from './ports/repositories/train-run-repository.port.js';
import type {
    ListTrainRunsQuery,
    SaveTrainRunInput,
    TrainRunDetails,
    TrainRunPage,
    TrainRunStopInput,
    TrainTimelineRun,
} from './train-run.types.js';

const errors = applicationErrors['trains-schedule'];

export class TrainsScheduleService {
    constructor(
        private readonly repository: TrainRunRepository,
        private readonly stations: StationsService,
        private readonly trains: TrainsService,
        private readonly transaction: Transaction,
    ) {}

    /** Проверяет место нового рейса в расписании под блокировкой поезда и сохраняет его. */
    create(input: SaveTrainRunInput): Promise<TrainRunDetails> {
        return this.transaction.run(async (context) => {
            const trainId = await this.resolveTrainId(input, context);
            const [train] = await this.trains.lockForScheduling([trainId], context);
            if (!train)
                throw applicationErrors.trains.TRAIN_NOT_FOUND({ details: { id: trainId } });

            const schedule = await this.repository.findForTrain(train.id, context);
            const run = await this.buildTrainRun(randomUUID(), train, input, context);
            verifyAssignment(toAssignment(run), train.id, schedule.map(toAssignment));
            await this.repository.insert(run, context);
            return run;
        });
    }

    /**
     * Заменяет рейс в одной транзакции, в том числе при назначении другого поезда.
     * Проверяет место рейса в новом расписании и защищает существующие стыковки в прежнем.
     */
    update(id: string, input: SaveTrainRunInput): Promise<TrainRunDetails> {
        const runId = id.toLowerCase();
        return this.transaction.run(async (context) => {
            const currentTrainId = await this.requireTrainId(runId, context);
            const nextTrainId = await this.resolveTrainId(input, context);
            // Lock both trains in the repository's ID order before reading or writing their runs.
            const locked = await this.trains.lockForScheduling(
                [currentTrainId, nextTrainId],
                context,
            );
            const currentSchedule = await this.repository.findForTrain(currentTrainId, context);
            const current = await this.requireCurrentRun(runId, currentSchedule, context);
            const nextTrain = locked.find((train) => train.id === nextTrainId);
            if (!nextTrain)
                throw applicationErrors.trains.TRAIN_NOT_FOUND({ details: { id: nextTrainId } });

            const keepTrain = currentTrainId === nextTrainId;
            const originalAssignments = currentSchedule.map(toAssignment);
            const nextAssignments = keepTrain
                ? originalAssignments
                : (await this.repository.findForTrain(nextTrainId, context)).map(toAssignment);
            const updated = await this.buildTrainRun(runId, nextTrain, input, context);
            const candidate = toAssignment(updated);
            verifyAssignment(candidate, nextTrainId, nextAssignments);
            verifyRemoval(
                toAssignment(current),
                originalAssignments,
                keepTrain ? candidate : undefined,
            );

            await this.repository.replace(updated, context);
            return updated;
        });
    }

    /** Удаляет рейс в транзакции после проверки стыковки соседних рейсов. */
    remove(id: string): Promise<void> {
        const runId = id.toLowerCase();
        return this.transaction.run(async (context) => {
            const trainId = await this.requireTrainId(runId, context);
            await this.trains.lockForScheduling([trainId], context);
            const schedule = await this.repository.findForTrain(trainId, context);
            const current = await this.requireCurrentRun(runId, schedule, context);
            verifyRemoval(toAssignment(current), schedule.map(toAssignment));
            await this.repository.delete(runId, context);
        });
    }

    /** Возвращает рейс с маршрутом или сообщает об отсутствии рейса с указанным UUID. */
    async getById(id: string): Promise<TrainRunDetails> {
        const run = await this.repository.findById(id);
        if (!run) {
            throw errors.RUN_NOT_FOUND({ details: { id } });
        }
        return run;
    }

    /** Получает страницу рейсов вместе с общим числом совпадений по заданным фильтрам. */
    getList(query: ListTrainRunsQuery): Promise<TrainRunPage> {
        return this.repository.findPage(query);
    }

    /** Помечает пересечения по времени и несовпадения крайних станций у рейсов поезда. */
    async getTimeline(trainId: string): Promise<TrainTimelineRun[]> {
        const train = await this.trains.getById(trainId);
        const runs = await this.repository.findForTrain(train.id);
        const issues = timelineIssues(runs.map(toAssignment));
        return runs.map((run) => ({ ...run, issues: [...(issues.get(run.id) ?? [])] }));
    }

    /** Определяет, какой поезд нужно заблокировать перед изменением рейса. */
    private async requireTrainId(id: string, context: TransactionContext): Promise<string> {
        const trainId = await this.repository.findTrainId(id, context);
        if (!trainId) throw errors.RUN_NOT_FOUND({ details: { id } });
        return trainId;
    }

    /** Проверяет рейс после блокировки и различает смену поезда и удаление рейса. */
    private async requireCurrentRun(
        id: string,
        schedule: readonly TrainRunDetails[],
        context: TransactionContext,
    ): Promise<TrainRunDetails> {
        const run = schedule.find((entry) => entry.id === id);
        if (run) return run;
        if (await this.repository.findTrainId(id, context))
            throw errors.RUN_CHANGED({ details: { id } });
        throw errors.RUN_NOT_FOUND({ details: { id } });
    }

    /** Принимает либо UUID поезда, либо вложенные данные для поиска или создания записи. */
    private async resolveTrainId(
        input: SaveTrainRunInput,
        context: TransactionContext,
    ): Promise<string> {
        if (input.trainId && !input.train) return input.trainId.toLowerCase();
        if (input.train && !input.trainId)
            return (await this.trains.resolveInline(input.train, context)).id;
        throw domainErrors['trains-schedule'].INVALID_TRAIN_SELECTION();
    }

    /** Находит станции в транзакции и собирает данные рейса после проверки остановок и маршрута. */
    private async buildTrainRun(
        id: string,
        train: TrainProps,
        input: SaveTrainRunInput,
        context: TransactionContext,
    ): Promise<TrainRunDetails> {
        const stops: { station: StationProps; stop: ScheduledStop }[] = [];
        for (const entry of input.stops) {
            const station = await this.resolveStation(entry, context);
            const stop = new ScheduledStop({ ...entry, stationId: station.id });
            stops.push({ station, stop });
        }

        const run = new TrainRun({ id, trainId: train.id, stops: stops.map(({ stop }) => stop) });
        return {
            id: run.id,
            train,
            departureDate: run.departureDate,
            arrivalDate: run.arrivalDate,
            stops: stops.map(({ station, stop }) => ({
                sequence: stop.sequence,
                station,
                arrivalAt: stop.arrivalAt,
                departureAt: stop.departureAt,
            })),
        };
    }

    /** Принимает либо UUID станции, либо вложенные данные для поиска или создания записи. */
    private resolveStation(
        entry: TrainRunStopInput,
        context: TransactionContext,
    ): Promise<StationProps> {
        if (entry.stationId && !entry.station)
            return this.stations.getById(entry.stationId, context);
        if (entry.station && !entry.stationId)
            return this.stations.resolveInline(entry.station, context);

        throw domainErrors['trains-schedule'].INVALID_SCHEDULED_STOP({
            details: {
                field: 'stationId',
                sequence: entry.sequence,
                reason: 'Укажите станцию одним способом: stationId или station',
            },
        });
    }
}

/** Берёт крайние станции и переводит время отправления и прибытия в миллисекунды. */
function toAssignment(run: TrainRunDetails): TrainAssignment {
    const first = run.stops[0];
    const last = run.stops.at(-1);
    if (!first?.departureAt || !last?.arrivalAt)
        throw new Error('Stored run is missing its endpoints');
    return {
        id: run.id,
        departure: Date.parse(first.departureAt),
        arrival: Date.parse(last.arrivalAt),
        origin: first.station,
        destination: last.station,
    };
}

/** Переводит пересечение времени или несовпадение станций в ошибку с указанием конфликтного рейса. */
function verifyAssignment(
    candidate: TrainAssignment,
    trainId: string,
    schedule: readonly TrainAssignment[],
) {
    const conflict = assignmentConflict(candidate, schedule);
    if (!conflict) return;
    const conflictingRunId = conflict.run.id;
    if (conflict.kind === 'overlap') {
        throw errors.TRAIN_TIME_OVERLAP({ details: { trainId, conflictingRunId } });
    }

    const { id: expectedStationId, name } = conflict.station;
    const reason =
        conflict.kind === 'origin'
            ? `Предыдущий рейс заканчивается на станции «${name}». Поезд должен отправиться оттуда.`
            : `Следующий рейс отправляется со станции «${name}». Этот рейс должен закончиться там.`;
    throw errors.TRAIN_LOCATION_MISMATCH({
        details: { trainId, conflictingRunId, expectedStationId, reason },
    });
}

/** Сообщает о разрыве расписания с указанием соседних рейсов, между которыми нарушится связь. */
function verifyRemoval(
    current: TrainAssignment,
    schedule: readonly TrainAssignment[],
    replacement?: TrainAssignment,
) {
    const gap = separationAfterRemoval(current, schedule, replacement);
    if (!gap) return;
    const { previous, next } = gap;
    throw errors.RUN_REMOVAL_GAP({
        details: {
            previousRunId: previous.id,
            nextRunId: next.id,
            reason: `Этот рейс связывает станции «${previous.destination.name}» и «${next.origin.name}» между соседними рейсами.`,
        },
    });
}
