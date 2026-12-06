import { ApplicationError } from './application-error.js';
import { DomainError } from './domain-error.js';
import type { ErrorDefinition, ErrorDetails, ErrorLayer, ErrorOptions } from './error.types.js';
import { InfrastructureError } from './infrastructure-error.js';
import type { LayeredError } from './layered-error.js';

type ContextDefinitions = Readonly<Record<string, ErrorDefinition<ErrorDetails | undefined>>>;
type LayerDefinitions = Readonly<Record<string, ContextDefinitions>>;

type DetailsOf<Definition> =
    Definition extends ErrorDefinition<undefined>
        ? undefined
        : Definition extends ErrorDefinition<infer Details>
          ? Details
          : never;

type CatalogErrorFactory<
    Layer extends ErrorLayer,
    Context extends string,
    Code extends string,
    Details extends ErrorDetails | undefined,
> = (
    ...args: [Details] extends [undefined]
        ? [options?: ErrorOptions<Details>]
        : [options: ErrorOptions<Details>]
) => LayeredError<Code, Details> & {
    readonly layer: Layer;
    readonly boundedContext: Context;
    readonly qualifiedCode: `${Lowercase<Layer>}.${Context}.${Code}`;
};

type LayerErrorCatalog<Layer extends ErrorLayer, Contexts extends LayerDefinitions> = {
    readonly [Context in keyof Contexts & string]: {
        readonly [Code in keyof Contexts[Context] & string]: CatalogErrorFactory<
            Layer,
            Context,
            Code,
            DetailsOf<Contexts[Context][Code]>
        >;
    };
};

const errorClasses = {
    DOMAIN: DomainError,
    APPLICATION: ApplicationError,
    INFRASTRUCTURE: InfrastructureError,
};

/**
 * Создаёт фабрики ошибок для заданного слоя и его ограниченных контекстов.
 * Сохраняет в сигнатурах точные коды ошибок и обязательность деталей.
 */
export function defineErrorCatalog<
    const Layer extends ErrorLayer,
    const Contexts extends LayerDefinitions,
>(layer: Layer, contexts: Contexts): LayerErrorCatalog<Layer, Contexts> {
    const ErrorClass = errorClasses[layer];
    const catalogs = Object.entries(contexts).map(([boundedContext, definitions]) => {
        const factories = Object.entries(definitions).map(
            ([code, definition]) =>
                [
                    code,
                    (options?: Partial<ErrorOptions<ErrorDetails | undefined>>) =>
                        new ErrorClass({
                            ...options,
                            code,
                            definition,
                            boundedContext,
                            details: options?.details,
                        }),
                ] as const,
        );
        return [boundedContext, Object.fromEntries(factories)] as const;
    });

    // Object.entries widens the context and code keys to string.
    return Object.fromEntries(catalogs) as unknown as LayerErrorCatalog<Layer, Contexts>;
}
