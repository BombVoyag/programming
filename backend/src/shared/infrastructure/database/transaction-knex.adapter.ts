import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import type { Transaction } from '../../application/ports/services/transaction/transaction.port.js';
import type { TransactionContext } from '../../application/ports/services/transaction/transaction.types.js';
import { KNEX_CONNECTION } from '../../tokens.js';
import { KnexTransactionContext } from './knex-transaction-context.js';

@Injectable()
export class TransactionKnexAdapter implements Transaction {
    constructor(@Inject(KNEX_CONNECTION) private readonly connection: Knex) {}

    /**
     * Выполняет переданную работу в транзакции Knex.
     * Успешное завершение фиксирует изменения, а ошибка приводит к откату.
     */
    run<Result>(work: (context: TransactionContext) => Promise<Result>): Promise<Result> {
        return this.connection.transaction((transaction) =>
            work(new KnexTransactionContext(transaction)),
        );
    }
}
