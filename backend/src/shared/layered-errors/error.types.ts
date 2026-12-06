export type ErrorLayer = 'DOMAIN' | 'APPLICATION' | 'INFRASTRUCTURE';

export type ErrorType =
    | 'VALIDATION_ERROR'
    | 'BUSINESS_RULE_VIOLATION'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'AUTHENTICATION_ERROR'
    | 'AUTHORIZATION_ERROR'
    | 'TECHNICAL_ERROR'
    | 'UNEXPECTED_ERROR';

export type ErrorDetails = Record<string, unknown>;

export interface ErrorDefinition<Details extends ErrorDetails | undefined> {
    readonly type: ErrorType;
    readonly message: string;
    readonly retryable?: boolean;
    readonly exposeDetails?: boolean;
    readonly __details?: Details;
}

/**
 * Связывает описание ошибки с типом её деталей для фабрики каталога.
 * Возвращает исходный объект описания.
 */
export function defineError<Details extends ErrorDetails | undefined = undefined>(
    definition: Omit<ErrorDefinition<Details>, '__details'>,
): ErrorDefinition<NoInfer<Details>> {
    return definition;
}

type ErrorDetailsParam<Details> = [Details] extends [undefined]
    ? { readonly details?: undefined }
    : { readonly details: Details };

export type ErrorOptions<Details extends ErrorDetails | undefined> = {
    readonly context?: Record<string, unknown>;
    readonly cause?: unknown;
} & ErrorDetailsParam<Details>;

export type LayeredErrorParams<Code extends string, Details extends ErrorDetails | undefined> = {
    readonly code: Code;
    readonly definition: ErrorDefinition<Details>;
    readonly boundedContext?: string;
} & ErrorOptions<NoInfer<Details>>;
