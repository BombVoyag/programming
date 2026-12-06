import type { ErrorDetails, LayeredErrorParams } from './error.types.js';
import { LayeredError } from './layered-error.js';

export class ApplicationError<
    Code extends string,
    Details extends ErrorDetails | undefined = undefined,
> extends LayeredError<Code, Details> {
    constructor(params: LayeredErrorParams<Code, Details>) {
        super('APPLICATION', params);
    }
}
