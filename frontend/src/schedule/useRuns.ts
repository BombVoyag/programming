import { useEffect, useState } from 'react';
import { getRuns } from './api';
import type { RunPage } from './types';

type Result = { key: string; data: RunPage } | { key: string; error: string };

/**
 * Загружает страницу расписания с короткой задержкой для ввода фильтров.
 * При смене запроса или версии отменяет предыдущую загрузку.
 */
export function useRuns(query: string, version: number) {
    const [result, setResult] = useState<Result>();
    const key = `${version}:${query}`;

    useEffect(() => {
        const controller = new AbortController();
        const timeout = window.setTimeout(async () => {
            try {
                const data = await getRuns(query, controller.signal);
                if (!controller.signal.aborted) setResult({ key, data });
            } catch (error) {
                if (!controller.signal.aborted) {
                    setResult({
                        key,
                        error: error instanceof Error ? error.message : 'Попробуйте ещё раз.',
                    });
                }
            }
        }, 180);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [key, query]);

    const current = result?.key === key ? result : undefined;
    return {
        loading: !current,
        data: current && 'data' in current ? current.data : undefined,
        error: current && 'error' in current ? current.error : undefined,
    };
}
