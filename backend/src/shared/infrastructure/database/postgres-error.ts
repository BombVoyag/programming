/** Сопоставляет ошибку PostgreSQL с именем ограничения и списком допустимых кодов SQLSTATE. */
export function isConstraintError(error: unknown, constraint: string, ...codes: string[]): boolean {
    return (
        error instanceof Error &&
        'code' in error &&
        typeof error.code === 'string' &&
        codes.includes(error.code) &&
        'constraint' in error &&
        error.constraint === constraint
    );
}
