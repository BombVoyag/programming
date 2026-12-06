import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import type { ListTrainRunsQuery, TrainRunDetails, TrainRunPage } from '../../train-run.types.js';

export const TRAIN_RUN_REPOSITORY = Symbol('TRAIN_RUN_REPOSITORY');

export interface TrainRunRepository {
    insert(run: TrainRunDetails, context: TransactionContext): Promise<void>;
    replace(run: TrainRunDetails, context: TransactionContext): Promise<void>;
    delete(id: string, context: TransactionContext): Promise<void>;
    findTrainId(id: string, context: TransactionContext): Promise<string | undefined>;
    findForTrain(trainId: string, context?: TransactionContext): Promise<TrainRunDetails[]>;
    findById(id: string): Promise<TrainRunDetails | undefined>;
    findPage(query: ListTrainRunsQuery): Promise<TrainRunPage>;
}
