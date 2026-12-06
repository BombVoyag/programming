import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Drawer } from '../components/Drawer';
import type { Directory } from '../components/useDirectory';
import { createTrain, deleteTrain, updateTrain } from './api';
import type { Train } from './types';

type Screen = { kind: 'list' | 'create' } | { kind: 'edit' | 'delete'; train: Train };

const titles = {
    list: 'Поезда',
    create: 'Новый поезд',
    edit: 'Редактирование поезда',
    delete: 'Удалить поезд?',
};

interface TrainsDrawerProps {
    directory: Directory<Train>;
    onChanged: () => void;
    onClose: () => void;
}

/** Управляет поиском поездов, формой справочника и подтверждением удаления. */
export function TrainsDrawer({ directory, onChanged, onClose }: TrainsDrawerProps) {
    const [screen, setScreen] = useState<Screen>({ kind: 'list' });
    const [search, setSearch] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    /** Переключает экран справочника и сбрасывает сообщения предыдущего действия. */
    function show(next: Screen) {
        setScreen(next);
        setError('');
        setNotice('');
    }

    /** Управляет отправкой изменений и обновляет список после успешного ответа. */
    async function change(action: () => Promise<string>) {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            setNotice(await action());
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

    /** Читает номер и необязательное название и сохраняет поезд в текущем режиме формы. */
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const number = String(fields.get('number') ?? '').trim();
        const name = String(fields.get('name') ?? '').trim() || undefined;
        if (!number) {
            setError('Укажите номер поезда.');
            return;
        }

        const edited = screen.kind === 'edit' ? screen.train : undefined;
        void change(async () => {
            const train = edited
                ? await updateTrain(edited.id, { number, name })
                : await createTrain({ number, name });
            setSearch('');
            return `Поезд ${train.number} ${edited ? 'обновлён' : 'добавлен'}`;
        });
    }

    if (screen.kind === 'create' || screen.kind === 'edit') {
        const train = screen.kind === 'edit' ? screen.train : undefined;
        return (
            <Drawer title={titles[screen.kind]} onClose={onClose} busy={busy}>
                <form className="drawer-form" onSubmit={save}>
                    <div className="drawer-body station-editor">
                        <fieldset className="train-fields" disabled={busy}>
                            <label className="field">
                                <span>Номер поезда</span>
                                <input
                                    name="number"
                                    required
                                    autoFocus
                                    defaultValue={train?.number}
                                />
                            </label>
                            <label className="field">
                                <span>Название</span>
                                <input name="name" defaultValue={train?.name} />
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
                                onClick={() => show({ kind: 'list' })}
                            >
                                Отмена
                            </button>
                            <button type="submit" className="button primary" disabled={busy}>
                                {busy ? 'Сохранение…' : 'Сохранить поезд'}
                            </button>
                        </div>
                    </footer>
                </form>
            </Drawer>
        );
    }

    if (screen.kind === 'delete') {
        const train = screen.train;
        return (
            <Drawer title={titles.delete} onClose={onClose} busy={busy}>
                <div className="drawer-body station-editor">
                    <div className="station-summary">
                        <strong>{train.number}</strong>
                        {train.name && <span>{train.name}</span>}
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
                            onClick={() => show({ kind: 'list' })}
                        >
                            Отмена
                        </button>
                        <button
                            type="button"
                            className="button danger"
                            disabled={busy}
                            onClick={() =>
                                void change(async () => {
                                    await deleteTrain(train.id);
                                    return `Поезд ${train.number} удалён`;
                                })
                            }
                        >
                            {busy ? 'Удаление…' : 'Удалить поезд'}
                        </button>
                    </div>
                </footer>
            </Drawer>
        );
    }

    const term = search.trim().toLowerCase();
    const trains = term
        ? directory.items.filter(
              (train) =>
                  train.number.toLowerCase().includes(term) ||
                  train.name?.toLowerCase().includes(term),
          )
        : directory.items;
    return (
        <Drawer title={titles.list} onClose={onClose}>
            <div className="drawer-body station-list-body">
                <label className="control search-control station-search">
                    <Search size={20} aria-hidden="true" />
                    <input
                        type="search"
                        aria-label="Номер или название поезда"
                        placeholder="Номер или название поезда"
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
                        Загрузка поездов…
                    </p>
                )}
                {directory.error && (
                    <div className="station-load-error">
                        <p className="form-error" role="alert">
                            {directory.error}
                        </p>
                        <button type="button" className="text-button" onClick={directory.reload}>
                            Повторить загрузку
                        </button>
                    </div>
                )}
                {!directory.loading &&
                    !directory.error &&
                    (trains.length ? (
                        <table
                            className="station-table train-directory-table"
                            aria-label="Справочник поездов"
                        >
                            <thead>
                                <tr>
                                    <th scope="col">Номер</th>
                                    <th scope="col">Название</th>
                                    <th scope="col" aria-label="Действия" />
                                </tr>
                            </thead>
                            <tbody>
                                {trains.map((train) => (
                                    <tr key={train.id}>
                                        <th scope="row">{train.number}</th>
                                        <td>{train.name ?? '—'}</td>
                                        <td>
                                            <div className="station-row-actions">
                                                <button
                                                    type="button"
                                                    className="icon-button"
                                                    aria-label={`Редактировать поезд ${train.number}`}
                                                    onClick={() => show({ kind: 'edit', train })}
                                                >
                                                    <Pencil size={17} aria-hidden="true" />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="icon-button station-remove"
                                                    aria-label={`Удалить поезд ${train.number}`}
                                                    onClick={() => show({ kind: 'delete', train })}
                                                >
                                                    <Trash2 size={17} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="station-help">
                            {term ? 'Поезда не найдены.' : 'В справочнике пока нет поездов.'}
                        </p>
                    ))}
            </div>
            <footer className="drawer-footer">
                <button
                    type="button"
                    className="button primary station-new"
                    onClick={() => show({ kind: 'create' })}
                >
                    <Plus size={19} aria-hidden="true" /> Новый поезд
                </button>
            </footer>
        </Drawer>
    );
}
