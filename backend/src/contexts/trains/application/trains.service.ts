import { randomUUID } from 'node:crypto';
import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import { applicationErrors } from '@/shared/layered-errors/catalogs/application/index.js';
import { Train } from '../domain/train.entity.js';
import type { TrainInput, TrainProps } from '../domain/train.entity.js';
import type { TrainRepository } from './ports/repositories/train-repository.port.js';

const errors = applicationErrors.trains;

export class TrainsService {
    constructor(private readonly repository: TrainRepository) {}

    /** Возвращает весь справочник при пустом запросе и ищет совпадения по номеру или названию. */
    getList(search?: string): Promise<TrainProps[]> {
        return this.repository.findAll(search);
    }

    /** Возвращает поезд из справочника или сообщает, что указанный UUID не найден. */
    async getById(id: string): Promise<TrainProps> {
        const train = await this.repository.findById(id);
        if (!train) throw errors.TRAIN_NOT_FOUND({ details: { id } });
        return train;
    }

    /** Назначает поезду новый UUID и сохраняет нормализованные данные. */
    async create(input: TrainInput): Promise<TrainProps> {
        const train = new Train({ ...input, id: randomUUID() });
        await this.repository.insert(train);
        return train;
    }

    /** Сохраняет проверенные данные поезда, приводя его UUID к нижнему регистру. */
    async update(id: string, input: TrainInput): Promise<TrainProps> {
        const train = new Train({ ...input, id: id.toLowerCase() });
        if (!(await this.repository.update(train))) {
            throw errors.TRAIN_NOT_FOUND({ details: { id } });
        }
        return train;
    }

    /** Удаляет поезд по идентификатору и сообщает, если записи нет в справочнике. */
    async remove(id: string): Promise<void> {
        if (!(await this.repository.delete(id))) {
            throw errors.TRAIN_NOT_FOUND({ details: { id } });
        }
    }

    /** Находит или создаёт поезд по вложенным данным в транзакции сохранения рейса. */
    async resolveInline(input: TrainInput, context: TransactionContext): Promise<TrainProps> {
        const train = new Train({ ...input, id: randomUUID() });
        const resolved = await this.repository.findOrInsert(train, context);
        if (!resolved) throw errors.TRAIN_NOT_FOUND({ details: { number: train.number } });
        return resolved;
    }

    /** Блокирует поезда на время транзакции, чтобы изменения их расписания выполнялись последовательно. */
    lockForScheduling(ids: readonly string[], context: TransactionContext): Promise<TrainProps[]> {
        return this.repository.lockByIds(ids, context);
    }
}
