import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Drawer } from '../components/Drawer';
import type { Directory } from '../components/useDirectory';
import { StationFields } from '../stations/StationFields';
import type { StationDirectory } from '../stations/useStations';
import { TrainSelect } from '../trains/TrainSelect';
import type { Train } from '../trains/types';
import { createRun, deleteRun, updateRun } from './api';
import { formatScheduleTime, localScheduleTime, shortDate } from './format';
import type { TrainRun } from './types';

/** Использует одну форму для нового рейса и редактирования с подстановкой исходного маршрута. */
export function RunFormDrawer({
    directory,
    trains,
    initialTrainId,
    existingRun,
    onOpenStations,
    onOpenTrains,
    onClose,
    onSaved,
}: {
    directory: StationDirectory;
    trains: Directory<Train>;
    initialTrainId: string;
    existingRun?: TrainRun;
    onOpenStations: () => void;
    onOpenTrains: () => void;
    onClose: () => void;
    onSaved: (run: TrainRun) => void;
}) {
    const initialStopCount = existingRun?.stops.length ?? 2;
    const [stopKeys, setStopKeys] = useState(() =>
        Array.from({ length: initialStopCount }, (_, index) => index),
    );
    const [trainId, setTrainId] = useState(initialTrainId);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const nextStopKey = useRef(initialStopCount);
    const editing = existingRun !== undefined;

    /** Вставляет остановку перед конечной станцией и присваивает ей стабильный ключ. */
    function addStop() {
        const key = nextStopKey.current++;
        setStopKeys((current) => [...current.slice(0, -1), key, current[current.length - 1]]);
    }

    /** Собирает текущий порядок остановок и отправляет создание или замену рейса. */
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || !directory.stations.length || !trains.items.length) return;
        const formData = new FormData(event.currentTarget);
        /** Читает актуальное значение поля из нативной формы. */
        const field = (name: string) => String(formData.get(name) ?? '').trim();
        // Новая остановка требует перенумеровать маршрут в порядке отображения.
        const keepSequences = editing && stopKeys.every((key) => key < initialStopCount);

        /** Сохраняет исходную строку, если введённое московское время обозначает тот же момент. */
        function readTime(name: string, original?: string | null) {
            const value = field(name);
            if (!value) return null;
            return original && Date.parse(`${value}+03:00`) === Date.parse(original)
                ? original
                : value;
        }

        setError('');
        setSaving(true);
        try {
            const input = {
                trainId: field('trainId'),
                stops: stopKeys.map((key, sequence) => {
                    const prefix = `stop-${key}`;
                    const originalStop = existingRun?.stops[key];
                    return {
                        sequence: keepSequences ? (originalStop?.sequence ?? sequence) : sequence,
                        stationId: field(`${prefix}-station`),
                        arrivalAt: readTime(`${prefix}-arrival`, originalStop?.arrivalAt),
                        departureAt: readTime(`${prefix}-departure`, originalStop?.departureAt),
                    };
                }),
            };
            const saved = existingRun
                ? await updateRun(existingRun.id, input)
                : await createRun(input);
            onSaved(saved);
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : 'Не удалось сохранить рейс.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <Drawer
            title={editing ? 'Редактирование рейса' : 'Новый рейс'}
            onClose={onClose}
            busy={saving}
        >
            <form className="drawer-form" onSubmit={(event) => void submit(event)}>
                <div className="drawer-body">
                    <fieldset disabled={saving}>
                        <section className="form-section" aria-label="Поезд">
                            <div className="station-heading">
                                <h3>Поезд</h3>
                                <button
                                    type="button"
                                    className="text-button"
                                    onClick={onOpenTrains}
                                >
                                    Справочник поездов
                                </button>
                            </div>
                            {trains.loading && (
                                <p className="station-help" role="status">
                                    Загрузка поездов…
                                </p>
                            )}
                            {trains.error && (
                                <div className="station-load-error">
                                    <p className="form-error" role="alert">
                                        {trains.error}
                                    </p>
                                    <button
                                        type="button"
                                        className="text-button"
                                        onClick={trains.reload}
                                    >
                                        Повторить загрузку поездов
                                    </button>
                                </div>
                            )}
                            {!trains.loading && !trains.error && !trains.items.length && (
                                <p className="station-help">
                                    Добавьте поезд в справочник, чтобы назначить рейс.
                                </p>
                            )}
                            <TrainSelect
                                name="trainId"
                                trains={trains.items}
                                value={trainId}
                                onChange={setTrainId}
                            />
                        </section>
                        <section className="form-section stops-section" aria-label="Остановки">
                            <div className="station-heading">
                                <h3>Остановки</h3>
                                <button
                                    type="button"
                                    className="text-button"
                                    onClick={onOpenStations}
                                >
                                    Справочник станций
                                </button>
                            </div>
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
                                !directory.stations.length && (
                                    <p className="station-help">
                                        Добавьте станции в справочник, чтобы составить маршрут.
                                    </p>
                                )}
                            <ol className="stop-list">
                                {stopKeys.map((key, index) => {
                                    const first = index === 0;
                                    const last = index === stopKeys.length - 1;
                                    const intermediate = !first && !last;
                                    const prefix = `stop-${key}`;
                                    const originalStop = existingRun?.stops[key];
                                    return (
                                        <li key={key} className="stop-item">
                                            <div className="stop-header">
                                                <h4>
                                                    {first
                                                        ? 'Отправление'
                                                        : last
                                                          ? 'Прибытие'
                                                          : `Остановка ${index}`}
                                                </h4>
                                                {intermediate && (
                                                    <button
                                                        className="bare-icon remove-stop"
                                                        type="button"
                                                        aria-label={`Удалить остановку ${index}`}
                                                        onClick={() =>
                                                            setStopKeys((current) =>
                                                                current.filter(
                                                                    (entry) => entry !== key,
                                                                ),
                                                            )
                                                        }
                                                    >
                                                        <Trash2 aria-hidden="true" size={16} />
                                                    </button>
                                                )}
                                            </div>
                                            <div
                                                className={
                                                    intermediate
                                                        ? 'stop-fields intermediate-fields'
                                                        : 'stop-fields'
                                                }
                                            >
                                                <StationFields
                                                    name={`${prefix}-station`}
                                                    stations={directory.stations}
                                                    initialStationId={originalStop?.station.id}
                                                />
                                                {(!first || originalStop?.arrivalAt) && (
                                                    <RunTimeField
                                                        name={`${prefix}-arrival`}
                                                        label="Время прибытия"
                                                        original={originalStop?.arrivalAt}
                                                        required={!first}
                                                    />
                                                )}
                                                {(!last || originalStop?.departureAt) && (
                                                    <RunTimeField
                                                        name={`${prefix}-departure`}
                                                        label="Время отправления"
                                                        original={originalStop?.departureAt}
                                                        required={!last}
                                                    />
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                            <button
                                type="button"
                                className="button secondary add-stop"
                                onClick={addStop}
                            >
                                <Plus aria-hidden="true" size={20} />
                                Добавить остановку
                            </button>
                        </section>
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
                            onClick={onClose}
                            disabled={saving}
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className="button primary"
                            disabled={saving || !directory.stations.length || !trains.items.length}
                        >
                            {saving
                                ? 'Сохранение…'
                                : editing
                                  ? 'Сохранить изменения'
                                  : 'Создать рейс'}
                        </button>
                    </div>
                </footer>
            </form>
        </Drawer>
    );
}

interface RunTimeFieldProps {
    name: string;
    label: string;
    original?: string | null;
    required: boolean;
}

/** Показывает московское время и выбирает шаг ввода, сохраняющий исходную точность. */
function RunTimeField({ name, label, original, required }: RunTimeFieldProps) {
    const localTime = original ? localScheduleTime(original) : '';
    const seconds = Number(localTime.slice(17));
    const step = seconds % 1 ? 0.001 : seconds ? 1 : 60;
    return (
        <label className="field time-entry">
            <span>{label}</span>
            <input
                name={name}
                required={required}
                type="datetime-local"
                defaultValue={localTime}
                step={step}
            />
        </label>
    );
}

/** Показывает остановки рейса и открывает редактирование или подтверждение удаления. */
export function RouteDrawer({
    run,
    onEdit,
    onClose,
    onDeleted,
}: {
    run: TrainRun;
    onEdit: (run: TrainRun) => void;
    onClose: () => void;
    onDeleted: (run: TrainRun) => void;
}) {
    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');
    const departureAt = run.stops[0]?.departureAt;
    const departure = departureAt ? formatScheduleTime(departureAt) : undefined;

    /** Переключает подтверждение и очищает сообщение от предыдущей попытки удаления. */
    function toggleConfirmation() {
        setError('');
        setConfirming((current) => !current);
    }

    /** Удаляет рейс после подтверждения и показывает ошибку в карточке, если запрос отклонён. */
    async function confirmDelete() {
        if (deleting) return;
        setError('');
        setDeleting(true);
        try {
            await deleteRun(run.id);
            onDeleted(run);
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : 'Не удалось удалить рейс.');
        } finally {
            setDeleting(false);
        }
    }

    return (
        <Drawer title={`Рейс ${run.train.number}`} onClose={onClose} busy={deleting}>
            <div className="drawer-body">
                {run.train.name && <h3 className="route-name">{run.train.name}</h3>}
                <ol className="stop-list read-route">
                    {run.stops.map((stop) => (
                        <li key={stop.sequence} className="stop-item">
                            <h4>{stop.station.name}</h4>
                            <div className="route-times">
                                {stop.arrivalAt && (
                                    <RouteTime label="Прибытие" value={stop.arrivalAt} />
                                )}
                                {stop.departureAt && (
                                    <RouteTime label="Отправление" value={stop.departureAt} />
                                )}
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
            <footer className="drawer-footer">
                {confirming && (
                    <div className="delete-prompt" role="status">
                        <h3>Удалить рейс {run.train.number}?</h3>
                        <p>
                            Отправление{' '}
                            {departure
                                ? `${departure.date} в ${departure.time}`
                                : shortDate(run.departureDate)}
                        </p>
                    </div>
                )}
                {error && (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                )}
                <div className="drawer-actions">
                    <button
                        type="button"
                        className={confirming ? 'button secondary' : 'button danger-outline'}
                        onClick={toggleConfirmation}
                        disabled={deleting}
                    >
                        {confirming ? (
                            'Отмена'
                        ) : (
                            <>
                                <Trash2 aria-hidden="true" size={17} />
                                Удалить рейс
                            </>
                        )}
                    </button>
                    {confirming && (
                        <button
                            type="button"
                            className="button danger"
                            disabled={deleting}
                            onClick={() => void confirmDelete()}
                        >
                            {deleting ? 'Удаление…' : 'Удалить рейс'}
                        </button>
                    )}
                    {!confirming && (
                        <button
                            type="button"
                            className="button primary"
                            onClick={() => onEdit(run)}
                        >
                            <Pencil aria-hidden="true" size={17} />
                            Редактировать рейс
                        </button>
                    )}
                </div>
            </footer>
        </Drawer>
    );
}

/** Показывает московское время остановки и сохраняет исходный момент в атрибуте dateTime. */
function RouteTime({ label, value }: { label: string; value: string }) {
    const { date, time } = formatScheduleTime(value);
    return (
        <div>
            <span className="route-time-label">{label}</span>
            <time dateTime={value}>
                <strong>{time}</strong> {date}
            </time>
        </div>
    );
}
