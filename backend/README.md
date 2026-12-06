<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Структура бэкенда

Для нового предметного контекста возьмите за основу `src/contexts/_template`.

- `domain` хранит сущности, агрегаты, объекты-значения и инварианты.
- `application` содержит сценарии использования и порты репозиториев и сервисов.
- `infrastructure` реализует порты, включая репозитории на Knex.
- `presentation` принимает HTTP-запросы и вызывает сценарии использования.

У каждого контекста один `<context>.module.ts` рядом с папками слоёв. В нём
регистрируются контроллеры, сценарии и адаптеры контекста. Добавьте этот модуль в `imports`
класса `ContextModule` в `src/contexts/context.module.ts`. Пример подключения есть у
`TrainsScheduleModule`.

`AppModule` подключает `ContextModule` и общие `DatabaseModule` и `ExceptionHandlingModule`.
Переиспользуемые компоненты лежат в `src/shared`.

### PostgreSQL

Создайте `backend/.env` по образцу `backend/.env.example` и укажите параметры своей базы.
Если вы выбрали схему через `SCHEMA_DATABASE`, она должна существовать до запуска миграций.
При запуске бэкенд проверяет соединение с базой.

Команды выполняются из каталога `backend` с Node.js 24.

```bash
npm run migration:make -- create_table
npm run migration:status
npm run migration:latest
npm run migration:rollback
```

Импортируйте `DatabaseModule` в модуль контекста, если его провайдеры используют
`KNEX_CONNECTION` или `TRANSACTION`. Репозиторий получает Knex по токену `KNEX_CONNECTION`.
Сценарий использования получает порт `Transaction` по токену `TRANSACTION` и передаёт
`TransactionContext` из `run` в репозиторий. В адаптере репозитория
`getKnexExecutor(connection, context)` выбирает клиент для выполнения запроса.

### Ошибки

Каталоги `domainErrors`, `applicationErrors` и `infrastructureErrors` находятся в
`src/shared/layered-errors/catalogs`. У каждого слоя есть папка, а определения каждого контекста
хранятся в отдельном файле внутри этой папки.

Например, для контекста `train` добавьте файл `catalogs/domain/train.ts` с определениями.

```typescript
import { defineError } from '../../error.types.js';

export const trainDomainErrors = {
    INVALID_TITLE: defineError<{ field: string }>({
        type: 'VALIDATION_ERROR',
        message: 'Укажите название',
        exposeDetails: true,
    }),
};
```

Зарегистрируйте определения в `catalogs/domain/index.ts`.

```typescript
import { defineErrorCatalog } from '../../error-catalog.js';
import { trainDomainErrors } from './train.js';

export const domainErrors = defineErrorCatalog('DOMAIN', { train: trainDomainErrors });
```

В доменном коде выберите ошибку через контекст.

```typescript
throw domainErrors.train.INVALID_TITLE({
    details: { field: 'title' },
});
```

Тип параметра `details` выводится из определения ошибки. Полные коды `domain.train.INVALID_TITLE`
и `domain.equipment.INVALID_TITLE` различают одинаковые локальные коды. HTTP-фильтр отправляет
полный код для клиентских ошибок. Для внутренних ошибок он возвращает общее сообщение, а
полный код пишет в лог. Ошибка подключения к БД находится в
`infrastructureErrors.database.DATABASE_UNAVAILABLE`.

### API расписания

| Метод | Путь | Действие |
| --- | --- | --- |
| `POST` | `/trains-schedule` | Создать рейс |
| `GET` | `/trains-schedule` | Получить страницу рейсов |
| `GET` | `/trains-schedule/timeline/:trainId` | Получить график одного поезда и отметки конфликтов |
| `GET` | `/trains-schedule/:id` | Получить рейс |
| `PUT` | `/trains-schedule/:id` | Заменить данные рейса, включая остановки |
| `DELETE` | `/trains-schedule/:id` | Удалить рейс и его остановки |

Список возвращает `items`, `page`, `limit` и `total`. По умолчанию это первая страница
из 20 рейсов в порядке отправления. Допустимый `limit` от 1 до 100.
`search` ищет по номеру или названию поезда. Для сортировки используйте `sortBy`
со значением `departureAt`, `arrivalAt`, `trainNumber`, `trainName`, `origin` или
`destination` и `sortDirection` со значением `asc` или `desc`.

Фильтры `trainName`, `trainNumber`, `origin`, `destination` и `arrivalStation` ищут
по части названия или номера без учёта регистра. `origin` и `destination` относятся к
первой и последней станции, а `arrivalStation` — к любой остановке с временем прибытия.
`departureDate` относится к отправлению с первой станции. `arrivalDate` относится к
прибытиям по фильтру `arrivalStation` или к конечной станции, если этот фильтр пропущен.
Обе даты задаются в формате `YYYY-MM-DD` по московскому времени.
В БД время прибытия и отправления хранится в остановках. Даты рейса вычисляются
по времени первой и последней остановок при чтении расписания.

Для `POST` и `PUT` передайте `trainId` из `GET /trains` и остановки в порядке следования.
В каждой остановке укажите `stationId` из `GET /stations`. В ответе поля `train` и `station`
содержат данные из справочников. Прежний запрос с объектом `train` сопоставляется по номеру
поезда, а `station` сопоставляется по коду или по названию для станции без кода.
Время без явного смещения считается московским. Время с явным смещением API
принимает в формате ISO 8601.

Сервер отклоняет пересечения интервалов одного поезда с момента первого отправления до
конечного прибытия. Время сравнивается с учётом часовых смещений. Отправление в момент
предыдущего прибытия допустимо на той же станции. При вставке рейса проверяются соединения с
предыдущим и следующим рейсами. Перенос или удаление рейса, который соединяет два соседних
рейса, возвращает `409 Conflict`, если образуется разрыв маршрута.

```json
{
    "trainId": "bd64b16c-ad13-46a1-8859-d6b36c281784",
    "stops": [
        {
            "sequence": 0,
            "stationId": "54c368f2-1418-4eca-83d9-f12f83be3695",
            "departureAt": "2026-12-05T23:50"
        },
        {
            "sequence": 1,
            "stationId": "13e9f4f0-d14b-4dd8-9d22-ed8099d74e8c",
            "arrivalAt": "2026-12-06T01:20"
        }
    ]
}
```

### API поездов

| Метод | Путь | Действие |
| --- | --- | --- |
| `GET` | `/trains` | Получить справочник с поиском по номеру или названию через `search` |
| `GET` | `/trains/:id` | Получить поезд |
| `POST` | `/trains` | Создать поезд и получить его UUID |
| `PUT` | `/trains/:id` | Изменить номер и название поезда |
| `DELETE` | `/trains/:id` | Удалить поезд без назначенных рейсов |

Номер поезда уникален без учёта регистра. Миграция объединяет исторические ссылки по номеру
поезда. График помечает существующие пересечения и разрывы маршрутов в поле `issues`.

### API станций

| Метод | Путь | Действие |
| --- | --- | --- |
| `GET` | `/stations` | Получить справочник с поиском по названию или коду через `search` |
| `GET` | `/stations/:id` | Получить станцию |
| `POST` | `/stations` | Создать станцию и получить её UUID |
| `PUT` | `/stations/:id` | Изменить название и код станции |
| `DELETE` | `/stations/:id` | Удалить станцию из справочника |

Для создания и редактирования передайте `name` и, при наличии, строковый `code`.
Код уникален без учёта регистра. Станции без кода различаются по названию без учёта
регистра. При изменении справочника расписание показывает актуальные данные станции.
Попытка удалить станцию, которая используется в маршруте, возвращает `409 Conflict`.

Начальная миграция создаёт справочники станций и поездов, рейсы и остановки.
Чтобы создать схему в новой базе проекта Docker Compose, выполните команду.

```bash
docker compose exec backend npx knex --knexfile knexfile.mjs migrate:latest
```

### Тестовые данные

При каждом запуске сид очищает таблицы остановок, рейсов, поездов и станций и загружает
демонстрационные данные в одной транзакции. Он создаёт 19 станций, 15 поездов и 120 рейсов
с первым отправлением 5 декабря 2026 года. Поезда чередуют прямые и обратные рейсы
с паузами на станциях. В наборе есть ночные рейсы и промежуточные остановки.

В Docker Compose запустите сид после начальной миграции из образа `backend`.

```bash
docker compose exec backend npm run seed
```

Для запуска из `backend` с параметрами подключения из `.env.local` используйте команду.

```bash
npx dotenv run --file .env.local -- npm run seed
```

### Swagger

Вне `NODE_ENV=production` Swagger UI доступен по `/docs`, а спецификация OpenAPI по
`/docs-json` и `/docs-yaml`. Команда `npm run start:prod` задаёт `NODE_ENV=production`.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It installs `@nestjs/observe`, wires it into `AppModule` and `main.ts`, and writes the app key and secret into `.env`, which every `nest start` script (`start`, `start:dev`, `start:debug`) then loads. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/sdk) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
