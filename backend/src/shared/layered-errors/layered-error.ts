import type { ErrorDetails, ErrorLayer, ErrorType, LayeredErrorParams } from './error.types.js';

export abstract class LayeredError<
    Code extends string,
    Details extends ErrorDetails | undefined = undefined,
> extends Error {
    readonly code: Code;
    readonly layer: ErrorLayer;
    readonly boundedContext?: string;
    readonly type: ErrorType;
    readonly details?: Details;
    readonly context?: Record<string, unknown>;
    readonly timestamp = new Date();
    readonly retryable: boolean;
    readonly exposeDetails: boolean;

    /**
     * Создаёт ошибку из определения каталога и сохраняет исходную причину.
     * Флаги повтора и раскрытия деталей по умолчанию выключены.
     */
    protected constructor(layer: ErrorLayer, params: LayeredErrorParams<Code, Details>) {
        const { definition } = params;
        super(definition.message, { cause: params.cause });
        this.name = new.target.name;
        this.layer = layer;
        this.code = params.code;
        this.boundedContext = params.boundedContext;
        this.type = definition.type;
        this.details = params.details;
        this.context = params.context;
        this.retryable = definition.retryable ?? false;
        this.exposeDetails = definition.exposeDetails ?? false;
    }

    /** Дополняет код ошибки именами слоя и ограниченного контекста, если контекст задан. */
    get qualifiedCode(): string {
        if (this.boundedContext === undefined) {
            return this.code;
        }
        return `${this.layer.toLowerCase()}.${this.boundedContext}.${this.code}`;
    }
}
