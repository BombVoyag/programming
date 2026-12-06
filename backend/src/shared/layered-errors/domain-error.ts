import type { ErrorDetails, LayeredErrorParams } from './error.types.js';
import { LayeredError } from './layered-error.js';

export class DomainError<
    Code extends string,
    Details extends ErrorDetails | undefined = undefined,
> extends LayeredError<Code, Details> {
    constructor(params: LayeredErrorParams<Code, Details>) {
        super('DOMAIN', params);
    }
}
