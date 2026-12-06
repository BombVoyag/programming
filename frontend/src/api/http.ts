interface ApiFailure {
    error?: { code?: string; message?: unknown; details?: { reason?: unknown } };
    message?: unknown;
}

/** Заменяет сетевые сбои понятным сообщением и передаёт отмену запроса вызывающему коду. */
async function sendRequest(url: string, init?: RequestInit): Promise<Response> {
    try {
        return await fetch(url, init);
    } catch (error) {
        if (init?.signal?.aborted) throw error;
        throw new Error('Сервер расписания недоступен.');
    }
}

/** Читает JSON и возвращает undefined для пустого или некорректного тела ответа. */
function readBody(response: Response): Promise<unknown> {
    return response.json().catch(() => undefined);
}

/** Выбирает причину ошибки для интерфейса. Для сбоев сервера использует общее сообщение. */
function requestError(response: Response, failure?: ApiFailure): Error {
    if (response.status >= 500) return new Error('Сервер расписания недоступен.');

    const reason = failure?.error?.details?.reason;
    const message = failure?.error?.message ?? failure?.message;
    if (typeof reason === 'string') return new Error(reason);
    if (typeof message === 'string') return new Error(message);
    if (Array.isArray(message)) {
        const first = message.find((item) => typeof item === 'string');
        if (first) return new Error(first);
    }
    return new Error('Сервер не смог обработать запрос.');
}

/** Проверяет статус HTTP и наличие JSON перед возвратом результата. */
export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await sendRequest(url, init);
    const body = await readBody(response);
    if (!response.ok || body === undefined) {
        throw requestError(response, body as ApiFailure | undefined);
    }
    return body as T;
}

/** Отправляет данные формы как JSON и возвращает сохранённую запись. */
export function saveJson<T>(url: string, method: 'POST' | 'PUT', input: unknown): Promise<T> {
    return requestJson<T>(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
    });
}

/** Считает удаление успешным при ответе 204 или при 404 с ожидаемым кодом ошибки. */
export async function deleteResource(url: string, notFoundCode: string): Promise<void> {
    const response = await sendRequest(url, { method: 'DELETE' });
    if (response.status === 204) return;

    const failure = (await readBody(response)) as ApiFailure | undefined;
    if (response.status === 404 && failure?.error?.code === notFoundCode) return;
    throw requestError(response, failure);
}
