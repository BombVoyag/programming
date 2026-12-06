import type { TransactionContext } from '@/shared/application/ports/services/transaction/transaction.types.js';
import type { StationProps } from '../../../domain/station.entity.js';

export const STATION_REPOSITORY = Symbol('STATION_REPOSITORY');

export interface StationRepository {
    insert(station: StationProps): Promise<void>;
    update(station: StationProps): Promise<boolean>;
    delete(id: string): Promise<boolean>;
    findById(id: string, context?: TransactionContext): Promise<StationProps | undefined>;
    findAll(search?: string): Promise<StationProps[]>;
    findOrInsert(station: StationProps, context: TransactionContext): Promise<StationProps>;
}
