import { useState } from 'react';
import { CalendarDays, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { shortDate } from './format';
import { emptyFilters, sortFields } from './types';
import type { RunFilters, SortValue } from './types';

interface ToolbarProps {
    filters: RunFilters;
    sort: SortValue;
    onFiltersChange: (filters: RunFilters) => void;
    onSortChange: (sort: SortValue) => void;
}

const extraFields = [
    { key: 'origin', label: 'Начальная станция', type: 'text', placeholder: 'Например, Москва' },
    {
        key: 'destination',
        label: 'Конечная станция',
        type: 'text',
        placeholder: 'Например, Казань',
    },
    {
        key: 'arrivalStation',
        label: 'Станция прибытия',
        type: 'text',
        placeholder: 'Любая остановка',
    },
    { key: 'arrivalDate', label: 'Дата прибытия', type: 'date', placeholder: undefined },
] as const;

/** Показывает поиск, сортировку и дополнительные фильтры с общим состоянием выдачи. */
export function RunToolbar({ filters, sort, onFiltersChange, onSortChange }: ToolbarProps) {
    const [expanded, setExpanded] = useState(false);
    const hasExtraFilters = extraFields.some(({ key }) => filters[key]);
    const hasFilters = Object.values(filters).some((value) => value.trim());

    /** Обновляет одно поле, сохраняя остальные условия поиска. */
    function change(field: keyof RunFilters, value: string) {
        onFiltersChange({ ...filters, [field]: value });
    }

    return (
        <div className="toolbar">
            <div className="toolbar-controls">
                <div className="control search-control">
                    <Search aria-hidden="true" size={22} />
                    <input
                        type="search"
                        aria-label="Название или номер поезда"
                        placeholder="Название или номер поезда"
                        value={filters.search}
                        onChange={(event) => change('search', event.target.value)}
                    />
                    {filters.search && (
                        <button
                            className="bare-icon clear-search"
                            type="button"
                            aria-label="Очистить поиск"
                            onClick={() => change('search', '')}
                        >
                            <X size={17} aria-hidden="true" />
                        </button>
                    )}
                </div>
                <label className="control date-control">
                    <CalendarDays aria-hidden="true" size={22} />
                    <span className={filters.departureDate ? undefined : 'placeholder'}>
                        {filters.departureDate
                            ? shortDate(filters.departureDate)
                            : 'Дата отправления'}
                    </span>
                    <ChevronDown aria-hidden="true" className="control-chevron" size={17} />
                    <input
                        type="date"
                        aria-label="Дата отправления"
                        value={filters.departureDate}
                        onInput={(event) => change('departureDate', event.currentTarget.value)}
                    />
                </label>
                <button
                    className={
                        hasExtraFilters
                            ? 'control filters-toggle has-filters'
                            : 'control filters-toggle'
                    }
                    type="button"
                    aria-expanded={expanded}
                    aria-controls="run-filters"
                    onClick={() => setExpanded((open) => !open)}
                >
                    <SlidersHorizontal aria-hidden="true" size={22} />
                    Фильтры
                </button>
                <label className="select-control sort-control">
                    <select
                        aria-label="Сортировка"
                        value={sort}
                        onChange={(event) => onSortChange(event.target.value as SortValue)}
                    >
                        {Object.entries(sortFields).flatMap(([field, label]) => [
                            <option key={`${field}:asc`} value={`${field}:asc`}>
                                {label} ↑
                            </option>,
                            <option key={`${field}:desc`} value={`${field}:desc`}>
                                {label} ↓
                            </option>,
                        ])}
                    </select>
                    <ChevronDown aria-hidden="true" size={17} />
                </label>
            </div>
            {expanded && (
                <div className="filters-panel" id="run-filters">
                    {extraFields.map(({ key, label, type, placeholder }) => (
                        <label className="field" key={key}>
                            <span>{label}</span>
                            <input
                                type={type}
                                placeholder={placeholder}
                                value={filters[key]}
                                onInput={(event) => change(key, event.currentTarget.value)}
                            />
                        </label>
                    ))}
                    <button
                        className="text-button"
                        type="button"
                        disabled={!hasFilters}
                        onClick={() => onFiltersChange({ ...emptyFilters })}
                    >
                        Сбросить фильтры
                    </button>
                </div>
            )}
        </div>
    );
}
