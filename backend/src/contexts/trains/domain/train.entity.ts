import { domainErrors } from '@/shared/layered-errors/catalogs/domain/index.js';

const errors = domainErrors.trains;

export interface TrainInput {
    readonly number: string;
    readonly name?: string | null;
}

export interface TrainProps {
    readonly id: string;
    readonly number: string;
    readonly name?: string;
}

export class Train implements TrainProps {
    readonly id: string;
    readonly number: string;
    readonly name?: string;

    /** Проверяет обязательные ID и номер, обрезает пробелы в номере и названии. */
    constructor(props: TrainInput & { readonly id: string }) {
        const number = props.number.trim();
        if (!props.id.trim()) {
            throw errors.INVALID_TRAIN({ details: { field: 'id' } });
        }
        if (!number) {
            throw errors.INVALID_TRAIN({ details: { field: 'number' } });
        }

        this.id = props.id;
        this.number = number;
        this.name = props.name?.trim() || undefined;
    }
}
