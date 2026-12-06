import { useState } from 'react';
import { CheckCircle2, MapPin, Plus, TrainFront, X } from 'lucide-react';
import { useDirectory } from './components/useDirectory';
import { scheduleQuery } from './schedule/api';
import { RouteDrawer, RunFormDrawer } from './schedule/RunDrawers';
import { RunToolbar } from './schedule/RunToolbar';
import { ScheduleTable } from './schedule/ScheduleTable';
import { TimelinePage } from './schedule/TimelinePage';
import { emptyFilters } from './schedule/types';
import type { RunFilters, SortField, SortValue, TrainRun } from './schedule/types';
import { useRuns } from './schedule/useRuns';
import { StationsDrawer } from './stations/StationsDrawer';
import { useStations } from './stations/useStations';
import { getTrains } from './trains/api';
import { TrainsDrawer } from './trains/TrainsDrawer';

/** Рисует декоративную схему путей в шапке табло. */
function RailLines() {
    return (
        <svg className="rail-lines" viewBox="0 0 640 84" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="rail-fade">
                    <stop stopColor="#e9f4e7" stopOpacity="0" />
                    <stop offset=".46" stopColor="#e9f4e7" stopOpacity=".85" />
                    <stop offset="1" stopColor="#e9f4e7" stopOpacity=".94" />
                </linearGradient>
            </defs>
            <g stroke="url(#rail-fade)" strokeWidth="1.25">
                <path d="M0 74h269c38 0 43-39 87-39h269" />
                <path d="M0 59h395c47 0 61-54 119-54h117" />
                <path d="M0 59h623" />
            </g>
            <g fill="#e9f4e7">
                <rect x="368" y="56" width="11" height="6" rx="2" />
                <rect x="508" y="2" width="11" height="6" rx="2" />
            </g>
        </svg>
    );
}

/** Управляет разделами табло, параметрами выдачи и открытыми карточками. */
export function App() {
    const [filters, setFilters] = useState<RunFilters>({ ...emptyFilters });
    const [sort, setSort] = useState<SortValue>('departureAt:asc');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(6);
    const [version, setVersion] = useState(0);
    const [view, setView] = useState<'schedule' | 'timeline'>('schedule');
    const [timelineTrainId, setTimelineTrainId] = useState('');
    const [draft, setDraft] = useState<{ trainId: string; existingRun?: TrainRun }>();
    const [stationsOpen, setStationsOpen] = useState(false);
    const [trainsOpen, setTrainsOpen] = useState(false);
    const [selected, setSelected] = useState<TrainRun>();
    const [notice, setNotice] = useState('');
    const state = useRuns(scheduleQuery(filters, sort, page, limit), version);
    const directory = useStations(Boolean(draft) || stationsOpen);
    const trainDirectory = useDirectory(
        getTrains,
        Boolean(draft) || trainsOpen || view === 'timeline',
    );
    const activeTimelineTrainId =
        trainDirectory.items.find((train) => train.id === timelineTrainId)?.id ??
        trainDirectory.items[0]?.id ??
        '';

    // Удаление рейса может сократить выдачу. В этом случае открываем последнюю доступную страницу.
    if (state.data) {
        const lastPage = Math.max(1, Math.ceil(state.data.total / limit));
        if (page > lastPage) setPage(lastPage);
    }

    /** Меняет условия поиска и начинает выдачу с первой страницы. */
    function changeFilters(value: RunFilters) {
        setFilters(value);
        setPage(1);
    }

    /** Применяет сортировку ко всей выдаче и возвращает на её первую страницу. */
    function changeSort(value: SortValue) {
        setSort(value);
        setPage(1);
    }

    /** Выбирает сортировку по столбцу и переключает направление при повторном нажатии. */
    function sortColumn(field: SortField) {
        changeSort(sort === `${field}:asc` ? `${field}:desc` : `${field}:asc`);
    }

    /** Запускает повторную загрузку расписания и графика поезда через номер версии. */
    function refresh() {
        setVersion((previous) => previous + 1);
    }

    /** Открывает форму с актуальными справочниками и исходным рейсом при редактировании. */
    function openRunForm(trainId: string, existingRun?: TrainRun) {
        directory.reload();
        trainDirectory.reload();
        setSelected(undefined);
        setDraft({ trainId, existingRun });
    }

    /** Закрывает форму и возвращает карточку исходного рейса при отмене редактирования. */
    function closeRunForm() {
        setSelected(draft?.existingRun);
        setDraft(undefined);
    }

    /** Обновляет выдачу после сохранения. После создания открывает первую страницу. */
    function handleSaved(run: TrainRun) {
        const editing = Boolean(draft?.existingRun);
        setDraft(undefined);
        if (!editing) setPage(1);
        setNotice(`Рейс ${run.train.number} ${editing ? 'обновлён' : 'создан'}`);
        refresh();
    }

    /** Закрывает карточку удалённого рейса и запрашивает актуальный список. */
    function handleDeleted(run: TrainRun) {
        setSelected(undefined);
        setNotice(`Рейс ${run.train.number} удалён`);
        refresh();
    }

    /** Открывает справочник станций и запрашивает свежие записи. */
    function openStations() {
        directory.reload();
        setStationsOpen(true);
    }

    /** Обновляет список станций и названия остановок в расписании. */
    function handleStationsChanged() {
        directory.reload();
        refresh();
    }

    /** Открывает справочник поездов и запрашивает свежие записи. */
    function openTrains() {
        trainDirectory.reload();
        setTrainsOpen(true);
    }

    /** Обновляет справочник и данные поездов в обоих разделах табло. */
    function handleTrainsChanged() {
        trainDirectory.reload();
        refresh();
    }

    return (
        <div className="layout">
            <header className="brand-bar">
                <span className="brand-icon">
                    <TrainFront aria-hidden="true" size={23} strokeWidth={1.6} />
                </span>
                <span>Табло</span>
                <nav aria-label="Разделы табло" className="board-nav">
                    <button
                        type="button"
                        className="board-tab"
                        aria-current={view === 'schedule' ? 'page' : undefined}
                        onClick={() => setView('schedule')}
                    >
                        Расписание
                    </button>
                    <button
                        type="button"
                        className="board-tab"
                        aria-current={view === 'timeline' ? 'page' : undefined}
                        onClick={() => {
                            if (view === 'schedule') trainDirectory.reload();
                            setView('timeline');
                        }}
                    >
                        График поездов
                    </button>
                </nav>
                <div className="board-tools">
                    <button
                        type="button"
                        className="button secondary directory-nav"
                        onClick={openTrains}
                    >
                        <TrainFront size={18} aria-hidden="true" /> Поезда
                    </button>
                    <button
                        type="button"
                        className="button secondary directory-nav"
                        onClick={openStations}
                    >
                        <MapPin size={18} aria-hidden="true" /> Станции
                    </button>
                </div>
            </header>
            <main>
                <section className="masthead">
                    <h1>{view === 'schedule' ? 'Расписание рейсов' : 'График поездов'}</h1>
                    <RailLines />
                    <button
                        type="button"
                        className="button accent"
                        onClick={() =>
                            openRunForm(view === 'timeline' ? activeTimelineTrainId : '')
                        }
                    >
                        <Plus size={21} aria-hidden="true" />
                        Новый рейс
                    </button>
                </section>
                {view === 'schedule' ? (
                    <section className="schedule-card" aria-label="Табло рейсов">
                        <RunToolbar
                            filters={filters}
                            sort={sort}
                            onFiltersChange={changeFilters}
                            onSortChange={changeSort}
                        />
                        <ScheduleTable
                            {...state}
                            filtered={Object.values(filters).some((value) => value.trim())}
                            sort={sort}
                            page={page}
                            limit={limit}
                            onSort={sortColumn}
                            onPage={setPage}
                            onLimit={(value) => {
                                setLimit(value);
                                setPage(1);
                            }}
                            onOpen={setSelected}
                            onRetry={refresh}
                            onReset={() => changeFilters({ ...emptyFilters })}
                        />
                    </section>
                ) : (
                    <TimelinePage
                        directory={trainDirectory}
                        trainId={activeTimelineTrainId}
                        revision={version}
                        onSelectTrain={setTimelineTrainId}
                        onOpenRun={setSelected}
                    />
                )}
            </main>
            {notice && (
                <div className="toast" role="status">
                    <CheckCircle2 size={21} aria-hidden="true" />
                    <span>{notice}</span>
                    <button
                        type="button"
                        className="bare-icon"
                        aria-label="Закрыть уведомление"
                        onClick={() => setNotice('')}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
            )}
            {draft && (
                <RunFormDrawer
                    directory={directory}
                    trains={trainDirectory}
                    initialTrainId={draft.trainId}
                    existingRun={draft.existingRun}
                    onOpenStations={openStations}
                    onOpenTrains={openTrains}
                    onClose={closeRunForm}
                    onSaved={handleSaved}
                />
            )}
            {selected && (
                <RouteDrawer
                    run={selected}
                    onEdit={(run) => openRunForm(run.train.id, run)}
                    onClose={() => setSelected(undefined)}
                    onDeleted={handleDeleted}
                />
            )}
            {stationsOpen && (
                <StationsDrawer
                    directory={directory}
                    onChanged={handleStationsChanged}
                    onClose={() => setStationsOpen(false)}
                />
            )}
            {trainsOpen && (
                <TrainsDrawer
                    directory={trainDirectory}
                    onChanged={handleTrainsChanged}
                    onClose={() => setTrainsOpen(false)}
                />
            )}
        </div>
    );
}
