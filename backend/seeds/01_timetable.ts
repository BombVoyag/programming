import type { Knex } from 'knex';
import { createHash } from 'node:crypto';

interface DemoStation {
    name: string;
    code: string;
    utcOffset?: string;
}

const stations = {
    moscowLeningrad: { name: 'Москва (Ленинградский вокзал)', code: 'DEMO-MSK-L' },
    moscowKazan: { name: 'Москва (Казанский вокзал)', code: 'DEMO-MSK-KZ' },
    moscowYaroslavl: { name: 'Москва (Ярославский вокзал)', code: 'DEMO-MSK-Y' },
    moscowKursk: { name: 'Москва (Курский вокзал)', code: 'DEMO-MSK-KR' },
    petersburgMoscow: { name: 'Санкт-Петербург (Московский вокзал)', code: 'DEMO-SPB-M' },
    petersburgBaltic: { name: 'Санкт-Петербург (Балтийский вокзал)', code: 'DEMO-SPB-B' },
    petersburgLadoga: { name: 'Санкт-Петербург (Ладожский вокзал)', code: 'DEMO-SPB-L' },
    tver: { name: 'Тверь', code: 'DEMO-TVR' },
    kazan: { name: 'Казань-1', code: 'DEMO-KZN' },
    petrozavodsk: { name: 'Петрозаводск', code: 'DEMO-PTR' },
    yekaterinburg: { name: 'Екатеринбург-Пассажирский', code: 'DEMO-EKB', utcOffset: '+05:00' },
    voronezh: { name: 'Воронеж-1', code: 'DEMO-VRN' },
    rostov: { name: 'Ростов-Главный', code: 'DEMO-RND' },
    novosibirsk: { name: 'Новосибирск-Главный', code: 'DEMO-NSK', utcOffset: '+07:00' },
    adler: { name: 'Адлер', code: 'DEMO-ADR' },
    pskov: { name: 'Псков', code: 'DEMO-PSK' },
    kirov: { name: 'Киров', code: 'DEMO-KRV' },
    yoshkarOla: { name: 'Йошкар-Ола', code: 'DEMO-YOL' },
    krasnoyarsk: { name: 'Красноярск-Пассажирский', code: 'DEMO-KRS', utcOffset: '+07:00' },
} satisfies Record<string, DemoStation>;

type StationKey = keyof typeof stations;
type IntermediateStop = readonly [
    station: StationKey,
    arrival: string,
    departure: string,
    daysAfterDeparture?: number,
];

interface Service {
    number: string;
    name: string;
    from: readonly [station: StationKey, time: string];
    to: readonly [station: StationKey, time: string, daysAfterDeparture?: number];
    via?: readonly IntermediateStop[];
}

const services: readonly Service[] = [
    {
        number: '001А',
        name: 'Северный экспресс',
        from: ['moscowLeningrad', '08:40'],
        to: ['petersburgMoscow', '12:30'],
        via: [['tver', '10:06', '10:08']],
    },
    {
        number: '028Г',
        name: 'Волжский',
        from: ['moscowKazan', '09:15'],
        to: ['kazan', '17:50'],
    },
    {
        number: '103Б',
        name: 'Белые ночи',
        from: ['petersburgLadoga', '10:20'],
        to: ['petrozavodsk', '15:05'],
    },
    {
        number: '072Е',
        name: 'Уральский',
        from: ['moscowYaroslavl', '13:10'],
        to: ['yekaterinburg', '04:20', 1],
    },
    {
        number: '118С',
        name: 'Донской',
        from: ['moscowKursk', '15:25'],
        to: ['rostov', '04:35', 1],
        via: [['voronezh', '22:30', '22:45']],
    },
    {
        number: '156А',
        name: 'Сибиряк',
        from: ['moscowYaroslavl', '20:05'],
        to: ['novosibirsk', '07:30', 2],
    },
    {
        number: '026С',
        name: 'Сочи',
        from: ['moscowKazan', '21:08'],
        to: ['adler', '00:35', 2],
        via: [['rostov', '14:12', '14:30', 1]],
    },
    {
        number: '045В',
        name: 'Псковский',
        from: ['petersburgBaltic', '07:10'],
        to: ['pskov', '10:45'],
    },
    {
        number: '177Т',
        name: 'Онежский',
        from: ['petersburgLadoga', '08:05'],
        to: ['petrozavodsk', '13:40'],
    },
    {
        number: '213Ф',
        name: 'Балтийский',
        from: ['pskov', '09:15'],
        to: ['petersburgBaltic', '12:55'],
    },
    {
        number: '024М',
        name: 'Вятка',
        from: ['moscowYaroslavl', '11:10'],
        to: ['kirov', '23:15'],
    },
    {
        number: '139Г',
        name: 'Марий Эл',
        from: ['moscowKazan', '11:59'],
        to: ['yoshkarOla', '01:10', 1],
    },
    {
        number: '016И',
        name: 'Саяны',
        from: ['moscowYaroslavl', '23:16'],
        to: ['krasnoyarsk', '06:20', 3],
    },
    {
        number: '119Й',
        name: 'Южный',
        from: ['rostov', '09:35'],
        to: ['adler', '15:05'],
    },
    {
        number: '751Р',
        name: 'Столица',
        from: ['tver', '10:45'],
        to: ['moscowLeningrad', '12:24'],
    },
];

const runsPerTrain = 8;
const minute = 60_000;
const dayLength = 24 * 60 * minute;

interface FixtureRun {
    id: string;
    train_id: string;
}

interface FixtureStop {
    train_run_id: string;
    sequence: number;
    station_id: string;
    arrival_at: string | null;
    departure_at: string | null;
}

type Fixture = { run: FixtureRun; stops: FixtureStop[] };

/** Очищает таблицы приложения и загружает демонстрационное расписание в одной транзакции. */
export async function seed(db: Knex): Promise<void> {
    const keys = Object.keys(stations) as StationKey[];
    const stationIds = Object.fromEntries(
        keys.map((key) => [key, fixtureId(`station:${key}`)]),
    ) as Record<StationKey, string>;
    const stationRows = keys.map((key) => {
        const { name, code } = stations[key];
        return { id: stationIds[key], name, code };
    });
    const trainRows = services.map(({ number, name }) => ({
        id: fixtureId(`train:${number}`),
        number,
        name,
    }));
    const fixtures = services.flatMap((service) =>
        Array.from({ length: runsPerTrain }, (_, index) => makeRun(service, index, stationIds)),
    );

    await db.transaction(async (trx) => {
        await trx.raw('TRUNCATE TABLE train_run_stops, train_runs, trains, stations');
        await trx('stations').insert(stationRows);
        await trx('trains').insert(trainRows);
        await trx('train_runs').insert(fixtures.map(({ run }) => run));
        await trx('train_run_stops').insert(fixtures.flatMap(({ stops }) => stops));
    });
}

/**
 * Строит рейс и его остановки по образцу маршрута.
 * Чередует направления с паузой между рейсами минимум в три часа.
 */
function makeRun(service: Service, index: number, stationIds: Record<StationKey, string>): Fixture {
    const [origin, departureTime] = service.from;
    const [destination, arrivalTime, arrivalDay = 0] = service.to;
    const firstDeparture = Date.parse(timestamp(origin, 0, departureTime));
    const lastArrival = Date.parse(timestamp(destination, arrivalDay, arrivalTime));
    const duration = lastArrival - firstDeparture;
    const tripSpacing = Math.ceil((duration + 3 * 60 * minute) / dayLength) * dayLength;
    const departure = firstDeparture + index * tripSpacing;
    const returning = index % 2 === 1;

    const run = {
        id: fixtureId(`connected-run:${service.number}:${index}`),
        train_id: fixtureId(`train:${service.number}`),
    };

    const outbound = [
        { station: origin, arrival: null, departure: firstDeparture },
        ...(service.via ?? []).map(([station, arrival, departure, nextDay = 0]) => ({
            station,
            arrival: Date.parse(timestamp(station, nextDay, arrival)),
            departure: Date.parse(timestamp(station, nextDay, departure)),
        })),
        { station: destination, arrival: lastArrival, departure: null },
    ];
    /** Переносит время остановки на текущий рейс с учётом направления и смещения станции от UTC. */
    function shiftTime(station: StationKey, time: number | null): string | null {
        if (time === null) return null;
        const elapsed = returning ? lastArrival - time : time - firstDeparture;
        return localTimestamp(station, departure + elapsed);
    }
    const route = returning ? outbound.toReversed() : outbound;
    const stops = route.map((stop, sequence) => {
        const arrival = shiftTime(stop.station, returning ? stop.departure : stop.arrival);
        const departure = shiftTime(stop.station, returning ? stop.arrival : stop.departure);
        return {
            train_run_id: run.id,
            sequence,
            station_id: stationIds[stop.station],
            arrival_at: arrival,
            departure_at: departure,
        };
    });
    return { run, stops };
}

/** Формирует строку местного времени станции для дня относительно 5 декабря 2026 года. */
function timestamp(key: StationKey, day: number, time: string): string {
    const date = new Date(Date.UTC(2026, 11, 5 + day)).toISOString().slice(0, 10);
    const station: DemoStation = stations[key];
    return `${date}T${time}:00${station.utcOffset ?? '+03:00'}`;
}

/** Форматирует абсолютный момент времени со смещением станции от UTC. */
function localTimestamp(key: StationKey, instant: number): string {
    const station: DemoStation = stations[key];
    const offset = station.utcOffset ?? '+03:00';
    const minutes = Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4, 6));
    const localInstant = instant + (offset.startsWith('-') ? -minutes : minutes) * minute;
    return `${new Date(localInstant).toISOString().slice(0, 19)}${offset}`;
}

/** Вычисляет детерминированный UUID по ключу демонстрационной записи для повторных загрузок. */
function fixtureId(key: string): string {
    const hash = createHash('sha256').update(`timetable-demo/${key}`).digest('hex');
    return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}
