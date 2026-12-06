import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import type { Knex } from 'knex';

/**
 * Собирает общую конфигурацию PostgreSQL для приложения и Knex CLI.
 * Читает `.env` при наличии файла и проверяет порт и имя схемы.
 */
export function createKnexConfig(): Knex.Config {
    const envFile = new URL('../../.env', import.meta.url);
    if (existsSync(envFile)) {
        loadEnvFile(envFile);
    }

    const port = Number(process.env.PORT_DATABASE ?? 5432);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new RangeError('PORT_DATABASE must be an integer between 1 and 65535');
    }

    const schema = process.env.SCHEMA_DATABASE || 'public';
    if (!/^[a-z_][a-z0-9_]*$/i.test(schema)) {
        throw new Error('SCHEMA_DATABASE must be a PostgreSQL identifier');
    }

    return {
        client: 'pg',
        connection: {
            host: process.env.HOST_DATABASE || '127.0.0.1',
            port,
            user: process.env.USER_DATABASE || 'programming',
            password: process.env.PASSWORD_DATABASE,
            database: process.env.NAME_DATABASE || 'programming',
        },
        searchPath: [schema],
        pool: { min: 0, max: 10 },
        migrations: {
            directory: fileURLToPath(new URL('../../migrations/', import.meta.url)),
            extension: 'ts',
            loadExtensions: ['.ts'],
            schemaName: schema,
        },
        seeds: {
            directory: fileURLToPath(new URL('../../seeds/', import.meta.url)),
            extension: 'ts',
            loadExtensions: ['.ts'],
        },
    };
}
