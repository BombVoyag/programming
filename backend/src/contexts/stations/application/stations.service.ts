import { randomUUID } from 'node:crypto';
import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import { applicationErrors } from '@/shared/layered-errors/catalogs/application/index.js';
import { Station } from '../domain/station.entity.js';
import type { StationInput, StationProps } from '../domain/station.entity.js';
import type { StationRepository } from './ports/repositories/station-repository.port.js';

const errors = applicationErrors.stations;

export class StationsService {
    constructor(private readonly repository: StationRepository) {}

    /** Возвращает весь справочник при пустом запросе и ищет совпадения по названию или коду. */
    getList(search?: string): Promise<StationProps[]> {
        return this.repository.findAll(search);
    }

    /** Ищет станцию в указанной транзакции, если она передана, и сообщает об отсутствии записи. */
    async getById(id: string, context?: TransactionContext): Promise<StationProps> {
        const station = await this.repository.findById(id, context);
        if (!station) throw errors.STATION_NOT_FOUND({ details: { id } });
        return station;
    }

    /** Назначает станции новый UUID и сохраняет нормализованные данные. */
    async create(input: StationInput): Promise<StationProps> {
        const station = new Station({ ...input, id: randomUUID() });
        await this.repository.insert(station);
        return station;
    }

    /** Проверяет новые данные станции и записывает их под существующим идентификатором. */
    async update(id: string, input: StationInput): Promise<StationProps> {
        const station = new Station({ ...input, id });
        if (!(await this.repository.update(station))) {
            throw errors.STATION_NOT_FOUND({ details: { id } });
        }
        return station;
    }

    /** Удаляет станцию по идентификатору и сообщает, если записи нет в справочнике. */
    async remove(id: string): Promise<void> {
        if (!(await this.repository.delete(id))) {
            throw errors.STATION_NOT_FOUND({ details: { id } });
        }
    }

    /** Находит или создаёт станцию по вложенным данным в транзакции сохранения рейса. */
    resolveInline(input: StationInput, context: TransactionContext): Promise<StationProps> {
        const station = new Station({ ...input, id: randomUUID() });
        return this.repository.findOrInsert(station, context);
    }
}
