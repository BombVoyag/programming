import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import type { TrainProps } from '../../../domain/train.entity.js';

export const TRAIN_REPOSITORY = Symbol('TRAIN_REPOSITORY');

export interface TrainRepository {
    insert(train: TrainProps): Promise<void>;
    update(train: TrainProps): Promise<boolean>;
    delete(id: string): Promise<boolean>;
    findById(id: string): Promise<TrainProps | undefined>;
    findAll(search?: string): Promise<TrainProps[]>;
    findOrInsert(train: TrainProps, context: TransactionContext): Promise<TrainProps | undefined>;
    lockByIds(ids: readonly string[], context: TransactionContext): Promise<TrainProps[]>;
}
