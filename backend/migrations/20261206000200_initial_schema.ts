import type { Knex } from 'knex';

/** Создаёт справочники и расписание в пустой базе данных. */
export async function up(db: Knex): Promise<void> {
    await db.schema.createTable('stations', (table) => {
        table.uuid('id').primary();
        table.text('name').notNullable();
        table.text('code');
    });
    await db.raw(
        'CREATE UNIQUE INDEX stations_code_unique ON stations (lower(code)) WHERE code IS NOT NULL',
    );
    await db.raw(
        'CREATE UNIQUE INDEX stations_name_without_code_unique ON stations (lower(name)) WHERE code IS NULL',
    );

    await db.schema.createTable('trains', (table) => {
        table.uuid('id').primary();
        table.text('number').notNullable();
        table.text('name');
    });
    await db.raw('CREATE UNIQUE INDEX trains_number_unique ON trains (lower(number))');

    await db.schema.createTable('train_runs', (table) => {
        table.uuid('id').primary();
        table.uuid('train_id').notNullable();
        table
            .foreign('train_id', 'train_runs_train_fk')
            .references('trains.id')
            .onDelete('RESTRICT');
    });

    await db.schema.createTable('train_run_stops', (table) => {
        table.uuid('train_run_id').notNullable().references('train_runs.id').onDelete('CASCADE');
        table.bigInteger('sequence').notNullable();
        table.uuid('station_id').notNullable();
        table.text('arrival_at');
        table.text('departure_at');

        table.primary(['train_run_id', 'sequence']);
        table
            .foreign('station_id', 'train_run_stops_station_fk')
            .references('stations.id')
            .onDelete('RESTRICT');
        table.index('station_id');
    });
}

/** Удаляет таблицы расписания, затем справочники. */
export async function down(db: Knex): Promise<void> {
    await db.schema.dropTable('train_run_stops');
    await db.schema.dropTable('train_runs');
    await db.schema.dropTable('trains');
    await db.schema.dropTable('stations');
}
