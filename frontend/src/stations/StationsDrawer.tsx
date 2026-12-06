import { useState } from 'react';
import type { FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Drawer } from '../components/Drawer';
import { createStation, deleteStation, updateStation } from './api';
import type { Station } from './types';
import type { StationDirectory } from './useStations';

type Screen = { kind: 'list' | 'create' } | { kind: 'edit' | 'delete'; station: Station };

const titles = {
    list: 'Станции',
    create: 'Новая станция',
    edit: 'Редактирование станции',
    delete: 'Удалить станцию?',
};

/** Управляет поиском станций, формой справочника и подтверждением удаления. */
export function StationsDrawer({
    directory,
    onChanged,
    onClose,
}: {
    directory: StationDirectory;
    onChanged: () => void;
    onClose: () => void;
}) {
    const [screen, setScreen] = useState<Screen>({ kind: 'list' });
    const [search, setSearch] = useState('');
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    /** Переключает экран справочника и сбрасывает сообщения предыдущего действия. */
    function show(next: Screen) {
        setError('');
        setNotice('');
        setScreen(next);
    }

    /** Возвращает список с сохранённой поисковой строкой. */
    function backToList() {
        show({ kind: 'list' });
    }

    /** Управляет отправкой изменений и обновляет список после успешного ответа. */
    async function change(action: () => Promise<string>) {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            const message = await action();
            setNotice(message);
            setScreen({ kind: 'list' });
            onChanged();
        } catch (failure) {
            setError(
                failure instanceof Error ? failure.message : 'Не удалось сохранить изменение.',
            );
        } finally {
            setBusy(false);
        }
    }

    /** Читает название и необязательный код и сохраняет запись для текущего режима формы. */
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const name = String(fields.get('name') ?? '').trim();
        const code = String(fields.get('code') ?? '').trim() || undefined;
        if (!name) {
            setError('Укажите название станции.');
            return;
        }

        const station = screen.kind === 'edit' ? screen.station : undefined;
        void change(async () => {
            if (station) {
                const saved = await updateStation(station.id, { name, code });
                return `Станция «${saved.name}» обновлена`;
            }
            const saved = await createStation({ name, code });
            setSearch('');
            return `Станция «${saved.name}» добавлена`;
        });
    }

    /** Удаляет выбранную станцию через общий обработчик изменений справочника. */
    function remove(station: Station) {
        void change(async () => {
            await deleteStation(station.id);
            return `Станция «${station.name}» удалена`;
        });
    }

    const searchTerm = search.trim().toLowerCase();
    const matchingStations = searchTerm
        ? directory.stations.filter(
              (station) =>
                  station.name.toLowerCase().includes(searchTerm) ||
                  station.code?.toLowerCase().includes(searchTerm),
          )
        : directory.stations;

    return (
        <Drawer title={titles[screen.kind]} onClose={onClose} busy={busy}>
            {screen.kind === 'list' && (
                <>
                    <div className="drawer-body station-list-body">
                        <label className="control search-control station-search">
                            <Search size={20} aria-hidden="true" />
                            <input
                                type="search"
                                aria-label="Название или код станции"
                                placeholder="Название или код станции"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                            />
                        </label>
                        {notice && (
                            <p className="station-notice" role="status">
                                {notice}
                            </p>
                        )}
                        {directory.loading && (
                            <p className="station-help" role="status">
                                Загрузка станций…
                            </p>
                        )}
                        {directory.error && (
                            <div className="station-load-error">
                                <p className="form-error" role="alert">
                                    {directory.error}
                                </p>
                                <button
                                    type="button"
                                    className="text-button"
                                    onClick={directory.reload}
                                >
                                    Повторить загрузку
                                </button>
                            </div>
                        )}
                        {!directory.loading &&
                            !directory.error &&
                            (matchingStations.length ? (
                                <StationTable
                                    stations={matchingStations}
                                    onEdit={(station) => show({ kind: 'edit', station })}
                                    onDelete={(station) => show({ kind: 'delete', station })}
                                />
                            ) : (
                                <p className="station-help">
                                    {searchTerm
                                        ? 'Станции не найдены.'
                                        : 'В справочнике пока нет станций.'}
                                </p>
                            ))}
                    </div>
                    <footer className="drawer-footer">
                        <button
                            type="button"
                            className="button primary station-new"
                            onClick={() => show({ kind: 'create' })}
                        >
                            <Plus size={19} aria-hidden="true" />
                            Новая станция
                        </button>
                    </footer>
                </>
            )}
            {(screen.kind === 'create' || screen.kind === 'edit') && (
                <form className="drawer-form" onSubmit={submit}>
                    <div className="drawer-body station-editor">
                        <fieldset disabled={busy} className="station-editor-fields">
                            <label className="field">
                                <span>Название станции</span>
                                <input
                                    name="name"
                                    required
                                    autoFocus
                                    defaultValue={screen.kind === 'edit' ? screen.station.name : ''}
                                />
                            </label>
                            <label className="field">
                                <span>Код станции</span>
                                <input
                                    name="code"
                                    defaultValue={screen.kind === 'edit' ? screen.station.code : ''}
                                />
                            </label>
                        </fieldset>
                    </div>
                    <footer className="drawer-footer">
                        {error && (
                            <p className="form-error" role="alert">
                                {error}
                            </p>
                        )}
                        <div className="drawer-actions">
                            <button
                                type="button"
                                className="button secondary"
                                disabled={busy}
                                onClick={backToList}
                            >
                                Отмена
                            </button>
                            <button type="submit" className="button primary" disabled={busy}>
                                {busy ? 'Сохранение…' : 'Сохранить станцию'}
                            </button>
                        </div>
                    </footer>
                </form>
            )}
            {screen.kind === 'delete' && (
                <>
                    <div className="drawer-body station-editor">
                        <div className="station-summary">
                            <strong>{screen.station.name}</strong>
                            {screen.station.code && (
                                <span className="station-code">{screen.station.code}</span>
                            )}
                        </div>
                    </div>
                    <footer className="drawer-footer">
                        {error && (
                            <p className="form-error" role="alert">
                                {error}
                            </p>
                        )}
                        <div className="drawer-actions">
                            <button
                                type="button"
                                className="button secondary"
                                autoFocus
                                disabled={busy}
                                onClick={backToList}
                            >
                                Отмена
                            </button>
                            <button
                                type="button"
                                className="button danger"
                                disabled={busy}
                                onClick={() => remove(screen.station)}
                            >
                                {busy ? 'Удаление…' : 'Удалить станцию'}
                            </button>
                        </div>
                    </footer>
                </>
            )}
        </Drawer>
    );
}

/** Выводит найденные станции с действиями редактирования и удаления для каждой строки. */
function StationTable({
    stations,
    onEdit,
    onDelete,
}: {
    stations: readonly Station[];
    onEdit: (station: Station) => void;
    onDelete: (station: Station) => void;
}) {
    return (
        <table className="station-table" aria-label="Справочник станций">
            <thead>
                <tr>
                    <th scope="col">Станция</th>
                    <th scope="col">Код</th>
                    <th scope="col" aria-label="Действия" />
                </tr>
            </thead>
            <tbody>
                {stations.map((station) => {
                    const label = station.code ? `${station.name}, ${station.code}` : station.name;
                    return (
                        <tr key={station.id}>
                            <th scope="row">{station.name}</th>
                            <td>
                                <span className="station-code">{station.code ?? '—'}</span>
                            </td>
                            <td>
                                <div className="station-row-actions">
                                    <button
                                        type="button"
                                        className="icon-button"
                                        aria-label={`Редактировать станцию ${label}`}
                                        onClick={() => onEdit(station)}
                                    >
                                        <Pencil size={17} aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        className="icon-button station-remove"
                                        aria-label={`Удалить станцию ${label}`}
                                        onClick={() => onDelete(station)}
                                    >
                                        <Trash2 size={17} aria-hidden="true" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
