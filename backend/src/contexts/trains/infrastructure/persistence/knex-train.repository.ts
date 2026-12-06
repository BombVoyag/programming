import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import { getKnexExecutor } from '@/shared/infrastructure/database/knex-transaction-context.js';
import { isConstraintError } from '@/shared/infrastructure/database/postgres-error.js';
import { substringPattern } from '@/shared/infrastructure/database/substring-pattern.js';
import { applicationErrors } from '@/shared/layered-errors/catalogs/application/index.js';
import { KNEX_CONNECTION } from '@/shared/tokens.js';
import type { TrainRepository } from '../../application/ports/repositories/train-repository.port.js';
import type { TrainProps } from '../../domain/train.entity.js';

const trainsTable = 'trains';
const errors = applicationErrors.trains;

interface TrainRow {
    id: string;
    number: string;
    name: string | null;
}

@Injectable()
export class KnexTrainRepository implements TrainRepository {
    constructor(@Inject(KNEX_CONNECTION) private readonly connection: Knex) {}

    /** Сохраняет поезд и преобразует конфликт номера в ошибку справочника. */
    async insert(train: TrainProps): Promise<void> {
        try {
            await this.connection<TrainRow>(trainsTable).insert({ id: train.id, ...values(train) });
        } catch (error) {
            throw trainWriteError(error);
        }
    }

    /** Обновляет номер и название поезда и возвращает признак того, что запись найдена. */
    async update(train: TrainProps): Promise<boolean> {
        try {
            return (
                (await this.connection<TrainRow>(trainsTable)
                    .where('id', train.id)
                    .update(values(train))) > 0
            );
        } catch (error) {
            throw trainWriteError(error);
        }
    }

    /** Удаляет поезд и выдаёт прикладную ошибку, если на него ссылается рейс. */
    async delete(id: string): Promise<boolean> {
        try {
            return (await this.connection<TrainRow>(trainsTable).where('id', id).delete()) > 0;
        } catch (error) {
            if (isConstraintError(error, 'train_runs_train_fk', '23001', '23503')) {
                throw errors.TRAIN_IN_USE({ details: { id } });
            }
            throw error;
        }
    }

    /** Читает запись по UUID и возвращает undefined при её отсутствии. */
    async findById(id: string): Promise<TrainProps | undefined> {
        const row = await this.connection<TrainRow>(trainsTable).where('id', id).first();
        return row && toTrain(row);
    }

    /** Ищет по номеру или названию без учёта регистра и упорядочивает поезда по номеру. */
    async findAll(search?: string): Promise<TrainProps[]> {
        const query = this.connection<TrainRow>(trainsTable);
        if (search?.trim()) {
            const pattern = substringPattern(search);
            query.where((match) =>
                match.whereILike('number', pattern).orWhereILike('name', pattern),
            );
        }
        const rows = await query.orderByRaw('lower(number), id');
        return rows.map(toTrain);
    }

    /** Добавляет поезд при уникальном номере и читает запись с этим номером без учёта регистра. */
    async findOrInsert(
        train: TrainProps,
        context: TransactionContext,
    ): Promise<TrainProps | undefined> {
        const db = getKnexExecutor(this.connection, context);
        await db<TrainRow>(trainsTable)
            .insert({ id: train.id, ...values(train) })
            .onConflict(db.raw('(lower(number))'))
            .ignore();
        const row = await db<TrainRow>(trainsTable)
            .whereRaw('lower(number) = lower(?)', [train.number])
            .first();
        return row && toTrain(row);
    }

    /** Блокирует поезда в порядке UUID, чтобы транзакции запрашивали их в одной последовательности. */
    async lockByIds(ids: readonly string[], context: TransactionContext): Promise<TrainProps[]> {
        const db = getKnexExecutor(this.connection, context);
        const rows = await db<TrainRow>(trainsTable).whereIn('id', ids).orderBy('id').forUpdate();
        return rows.map(toTrain);
    }
}

/** Готовит поля записи и сохраняет отсутствие названия как SQL NULL. */
function values(train: TrainProps) {
    return { number: train.number, name: train.name ?? null };
}

/** Возвращает данные поезда, заменяя SQL NULL в поле названия на undefined. */
function toTrain(row: TrainRow): TrainProps {
    return { id: row.id, number: row.number, name: row.name ?? undefined };
}

/** Преобразует нарушение уникальности номера поезда в прикладную ошибку. */
function trainWriteError(error: unknown): unknown {
    return isConstraintError(error, 'trains_number_unique', '23505')
        ? errors.DUPLICATE_TRAIN_NUMBER()
        : error;
}
