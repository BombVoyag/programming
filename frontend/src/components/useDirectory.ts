import { useEffect, useState } from 'react';

interface LoadResult<T> {
    version: number;
    items?: T[];
    error?: string;
}

export interface Directory<T> {
    items: readonly T[];
    error?: string;
    loading: boolean;
    reload: () => void;
}

const emptyItems: readonly never[] = [];

/**
 * Загружает справочник по запросу экрана. Повторная загрузка помечает прежний
 * результат устаревшим, а очистка эффекта отменяет запрос в работе.
 */
export function useDirectory<T>(
    load: (signal: AbortSignal) => Promise<T[]>,
    enabled: boolean,
): Directory<T> {
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState<LoadResult<T>>();

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        void load(controller.signal).then(
            (items) => {
                if (!controller.signal.aborted) setResult({ version, items });
            },
            (failure: unknown) => {
                if (!controller.signal.aborted) {
                    const error =
                        failure instanceof Error
                            ? failure.message
                            : 'Не удалось загрузить справочник.';
                    setResult({ version, error });
                }
            },
        );

        return () => controller.abort();
    }, [enabled, load, version]);

    const current = result?.version === version ? result : undefined;
    return {
        items: current?.items ?? emptyItems,
        error: current?.error,
        loading: enabled && !current,
        reload: () => setVersion((previous) => previous + 1),
    };
}
