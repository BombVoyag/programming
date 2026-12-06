import { Inject, Module } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import knex, { type Knex } from 'knex';
import { createKnexConfig } from '@/configuration/knex.config.js';
import { infrastructureErrors } from '../../layered-errors/catalogs/infrastructure/index.js';
import { KNEX_CONNECTION, TRANSACTION } from '../../tokens.js';
import { TransactionKnexAdapter } from './transaction-knex.adapter.js';

@Module({
    providers: [
        {
            provide: KNEX_CONNECTION,
            /** Проверяет доступность базы до передачи подключения другим компонентам. */
            useFactory: async () => {
                let db: Knex | undefined;
                try {
                    db = knex(createKnexConfig());
                    await db.raw('select 1+1 as result');
                    return db;
                } catch (cause) {
                    await db?.destroy();
                    throw infrastructureErrors.database.DATABASE_UNAVAILABLE({
                        details: {
                            datasource: 'postgres',
                            operation: 'connect',
                        },
                        cause,
                    });
                }
            },
        },
        { provide: TRANSACTION, useClass: TransactionKnexAdapter },
    ],
    exports: [KNEX_CONNECTION, TRANSACTION],
})
export class DatabaseModule implements OnApplicationShutdown {
    constructor(@Inject(KNEX_CONNECTION) private readonly connection: Knex) {}

    /** Закрывает пул подключений Knex при завершении приложения. */
    async onApplicationShutdown(): Promise<void> {
        await this.connection.destroy();
    }
}
