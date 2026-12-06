import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import { getKnexExecutor } from '@/shared/infrastructure/database/knex-transaction-context.js';
import { isConstraintError } from '@/shared/infrastructure/database/postgres-error.js';
import { substringPattern } from '@/shared/infrastructure/database/substring-pattern.js';
import { applicationErrors } from '@/shared/layered-errors/catalogs/application/index.js';
import { KNEX_CONNECTION } from '@/shared/tokens.js';
import type { StationRepository } from '../../application/ports/repositories/station-repository.port.js';
import type { StationProps } from '../../domain/station.entity.js';

const stationsTable = 'stations';
const errors = applicationErrors.stations;

interface StationRow {
    id: string;
    name: string;
    code: string | null;
}

@Injectable()
export class KnexStationRepository implements StationRepository {
    constructor(@Inject(KNEX_CONNECTION) private readonly connection: Knex) {}

    /** Сохраняет станцию и переводит нарушения уникальности в ошибки справочника. */
    async insert(station: StationProps): Promise<void> {
        try {
            await this.connection<StationRow>(stationsTable).insert({
                id: station.id,
                ...values(station),
            });
        } catch (error) {
            throw stationWriteError(error);
        }
    }

    /** Обновляет справочные данные и возвращает признак того, что запись найдена. */
    async update(station: StationProps): Promise<boolean> {
        try {
            const count = await this.connection<StationRow>(stationsTable)
                .where('id', station.id)
                .update(values(station));
            return count > 0;
        } catch (error) {
            throw stationWriteError(error);
        }
    }

    /** Удаляет станцию и выдаёт прикладную ошибку, если на неё ссылается остановка рейса. */
    async delete(id: string): Promise<boolean> {
        try {
            return (await this.connection<StationRow>(stationsTable).where('id', id).delete()) > 0;
        } catch (error) {
            if (isConstraintError(error, 'train_run_stops_station_fk', '23001', '23503')) {
                throw errors.STATION_IN_USE({ details: { id } });
            }
            throw error;
        }
    }

    /** Находит станцию по ID и защищает её от удаления на время переданной транзакции. */
    async findById(id: string, context?: TransactionContext): Promise<StationProps | undefined> {
        const db = getKnexExecutor(this.connection, context);
        const query = db<StationRow>(stationsTable).where('id', id);
        if (context) query.forKeyShare();
        const row = await query.first();
        return row && toStation(row);
    }

    /** Ищет по названию или коду без учёта регистра и упорядочивает станции по названию. */
    async findAll(search?: string): Promise<StationProps[]> {
        const query = this.connection<StationRow>(stationsTable);
        if (search?.trim()) {
            const pattern = substringPattern(search);
            query.where((match) => match.whereILike('name', pattern).orWhereILike('code', pattern));
        }
        const rows = await query.orderByRaw('lower(name), lower(code) NULLS LAST, id');
        return rows.map(toStation);
    }

    /**
     * Использует код станции, а при его отсутствии ищет по названию среди станций без кода.
     * Сравнение игнорирует регистр. При совпадении запрос возвращает сохранённые данные.
     */
    async findOrInsert(station: StationProps, context: TransactionContext): Promise<StationProps> {
        const db = getKnexExecutor(this.connection, context);
        const match = station.code
            ? db.raw('(lower(code)) WHERE code IS NOT NULL')
            : db.raw('(lower(name)) WHERE code IS NULL');

        const [row] = await db<StationRow>(stationsTable)
            .insert({ id: station.id, ...values(station) })
            .onConflict(match)
            .merge({ name: db.ref(`${stationsTable}.name`) })
            .returning('*');
        return toStation(row);
    }
}

/** Готовит поля записи и сохраняет отсутствие кода как SQL NULL. */
function values(station: StationProps) {
    return { name: station.name, code: station.code ?? null };
}

/** Возвращает данные станции, заменяя SQL NULL в поле кода на undefined. */
function toStation(row: StationRow): StationProps {
    return { id: row.id, name: row.name, code: row.code ?? undefined };
}

/** Различает повтор кода и повтор названия среди станций без кода по ограничению базы. */
function stationWriteError(error: unknown): unknown {
    if (isConstraintError(error, 'stations_code_unique', '23505')) return errors.DUPLICATE_CODE();
    if (isConstraintError(error, 'stations_name_without_code_unique', '23505')) {
        return errors.DUPLICATE_NAME_WITHOUT_CODE();
    }
    return error;
}
