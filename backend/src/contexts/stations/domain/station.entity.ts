import { domainErrors } from '@/shared/layered-errors/catalogs/domain/index.js';

const errors = domainErrors.stations;

export interface StationInput {
    readonly name: string;
    readonly code?: string | null;
}

export interface StationProps {
    readonly id: string;
    readonly name: string;
    readonly code?: string;
}

export class Station implements StationProps {
    readonly id: string;
    readonly name: string;
    readonly code?: string;

    /** Проверяет обязательные ID и название, обрезает пробелы в названии и коде. */
    constructor(props: StationInput & { readonly id: string }) {
        const name = props.name.trim();
        if (!props.id.trim()) {
            throw errors.INVALID_STATION({ details: { field: 'id' } });
        }
        if (!name) {
            throw errors.INVALID_STATION({ details: { field: 'name' } });
        }

        this.id = props.id;
        this.name = name;
        this.code = props.code?.trim() || undefined;
    }
}
