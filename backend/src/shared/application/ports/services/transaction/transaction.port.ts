import type { TransactionContext } from './transaction.types.js';

export interface Transaction {
    run<Result>(work: (context: TransactionContext) => Promise<Result>): Promise<Result>;
}
