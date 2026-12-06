import type { Knex } from 'knex';
import { transactionContextBrand } from '../../application/ports/services/transaction/transaction.types.js';
import type { TransactionContext } from '../../application/ports/services/transaction/transaction.types.js';

export class KnexTransactionContext implements TransactionContext {
    readonly [transactionContextBrand] = true;

    constructor(readonly transaction: Knex.Transaction) {}
}

/**
 * Возвращает транзакцию Knex из контекста или общее подключение при его отсутствии.
 * Отклоняет контекст, созданный другим адаптером.
 */
export function getKnexExecutor(connection: Knex, context?: TransactionContext): Knex {
    if (context === undefined) {
        return connection;
    }
    if (context instanceof KnexTransactionContext) {
        return context.transaction;
    }
    throw new TypeError('Expected a Knex transaction context');
}
