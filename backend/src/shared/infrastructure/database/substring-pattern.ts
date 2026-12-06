/**
 * Убирает пробелы по краям и экранирует спецсимволы для буквального поиска подстроки через `ILIKE`.
 */
export function substringPattern(value: string): string {
    return `%${value.trim().replace(/[\\%_]/g, '\\$&')}%`;
}
