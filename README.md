<div align="center">

![Newsdata.io logo](https://raw.githubusercontent.com/newsdataapi/newsdata-nodejs-client/main/newsdata-logo.png)

# Newsdata.io Node.js Client

[![npm version](https://img.shields.io/npm/v/newsdata-nodejs-client?logo=npm&color=cb3837)](https://www.npmjs.com/package/newsdata-nodejs-client)
[![npm downloads](https://img.shields.io/npm/dm/newsdata-nodejs-client?color=cb3837)](https://www.npmjs.com/package/newsdata-nodejs-client)
[![CI](https://img.shields.io/github/actions/workflow/status/newsdataapi/newsdata-nodejs-client/ci.yml?branch=main&logo=github&label=CI)](https://github.com/newsdataapi/newsdata-nodejs-client/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D22-green?logo=node.js)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-85EA2D)](https://newsdata.io/openapi.json)

</div>

Official Node.js client for the [Newsdata.io](https://newsdata.io) News API. It
wraps every API v2 endpoint (`news`, `market`, `crypto`, `sources`,
`count/news`, `count/market`, `count/crypto`), plus the v1 endpoints, with
client-side parameter validation, automatic retries with exponential backoff,
scroll/paginate helpers, and a typed error hierarchy. It also covers the
real-time WebSocket service end to end with `NewsDataApiWebSocket`: register,
list, and delete queries, and stream the matching news as it is published.

Zero runtime dependencies — uses the built-in `fetch` and `WebSocket`
(Node 22+).

## Installation

```bash
npm install newsdata-nodejs-client
```

## Quickstart

```js
import { NewsDataApiClient, NewsdataError } from 'newsdata-nodejs-client';

const client = new NewsDataApiClient(process.env.NEWSDATA_API_KEY);

try {
  const res = await client.news({
    q: 'bitcoin',
    country: ['us', 'gb'], // string or array of strings
    language: 'en',
  });
  for (const article of res.results) {
    console.log(article.title, '-', article.url);
  }
} catch (err) {
  if (err instanceof NewsdataError) console.error(err.message);
  else throw err;
}
```

CommonJS: the package is ESM-only, so load it with a dynamic `import()`.
CommonJS has no top-level `await`, so do it inside an async function:

```js
async function main() {
  const { NewsDataApiClient } = await import('newsdata-nodejs-client');
  const client = new NewsDataApiClient(process.env.NEWSDATA_API_KEY);
  const res = await client.news({ q: 'bitcoin', language: 'en' });
  console.log(res.total_results);
}

main().catch(console.error);
```

## Endpoints

The API has two versions. v2 is the current one; the v1 methods keep working
unchanged.

Each `params` value may be a single value or an array (arrays are sent
comma-separated). Parameter names are case-insensitive. See the
[Newsdata.io documentation](https://newsdata.io/documentation) — or the
[OpenAPI 3.1 spec](https://newsdata.io/openapi.json) — for the full
parameter reference per endpoint.

### v2

| Method | Endpoint | Notes |
|--------|----------|-------|
| `news(params)` | `/2/news` | Latest news, or historical with `from_date` / `to_date` |
| `market(params)` | `/2/market` | Market / financial news |
| `crypto(params)` | `/2/crypto` | Cryptocurrency news |
| `sources(params)` | `/2/sources` | Available sources (single page) |
| `countNews(params)` | `/2/count/news` | News counts per time interval; overall count in `total_results` |
| `countMarket(params)` | `/2/count/market` | Market counts per time interval; overall count in `total_results` |
| `countCrypto(params)` | `/2/count/crypto` | Crypto counts per time interval; overall count in `total_results` |
| `websocketRegisterNews(params)` | `/2/websocket/register/news` | Register a real-time news query |
| `websocketRegisterMarket(params)` | `/2/websocket/register/market` | Register a real-time market news query (needs market access) |
| `websocketRegister(params)` | `/2/websocket/register/news` | Deprecated: use `websocketRegisterNews` (or `websocketRegisterMarket` for market news) |
| `websocketFetch()` | `/2/websocket/fetch` | List registered queries |
| `websocketDelete(id)` | `/2/websocket/delete` | Delete a registered query |

v2 renames the filter vocabulary to snake_case and folds the four domain
filters into two:

| v1 | v2 |
|----|----|
| `qInTitle`, `qInMeta` | `q_in_title`, `q_in_meta` |
| `excludecountry`, `excludecategory`, `excludelanguage` | `exclude_country`, `exclude_category`, `exclude_language` |
| `domain`, `domainurl`, `excludedomain`, `excludedomainurl` | `source_url`, `exclude_source_url` |
| `prioritydomain` | `source_priority` |
| `full_content` | `content` |
| `removeduplicate`, `excludefield` | `remove_duplicate`, `exclude_field` |

`coin` and `market_id` keep their names. v2 also accepts `rawQuery` on every
endpoint that takes filters (`sources`, `websocketRegisterNews` and
`websocketRegisterMarket` included);
`websocketFetch()` and `websocketDelete(id)` take none.

v2 responses carry `total_results` and `next_page` where v1 carries
`totalResults` and `nextPage`; `scroll` merges under whichever pair the
endpoint uses.

```js
const res = await client.news({
  q_in_title: 'tesla',
  source_url: 'bbc.com',
  content: true,
});
console.log(res.total_results, res.next_page);
```

There is no `/2/archive` — `news()` covers historical news through
`from_date` / `to_date`.

### v1

| Method | Endpoint | Notes |
|--------|----------|-------|
| `latestApi(params)` | `/1/latest` | Latest news |
| `archiveApi(params)` | `/1/archive` | Historical news |
| `sourcesApi(params)` | `/1/sources` | Available sources (single page) |
| `cryptoApi(params)` | `/1/crypto` | Cryptocurrency news |
| `marketApi(params)` | `/1/market` | Market / financial news |
| `countApi(params)` | `/1/count` | News counts: one total, or one per time interval with `interval` (requires `from_date`, `to_date`) |
| `cryptoCountApi(params)` | `/1/crypto/count` | Crypto counts: one total, or one per time interval with `interval` (requires dates) |
| `marketCountApi(params)` | `/1/market/count` | Market counts: one total, or one per time interval with `interval` (requires dates) |

The real-time service is v2 only — there are no v1 WebSocket methods.

## Pagination

Endpoint methods return a `Promise` by default. The news and count methods take
two opt-in modes; `sources()`, `sourcesApi()`, `websocketRegisterNews()` and
`websocketRegisterMarket()` return a single response and reject both:

```js
// scroll: follow next_page cursors, resolve to one merged response.
const merged = await client.news({ q: 'news', scroll: true, maxResult: 200 });

// paginate: async generator, one response per page.
for await (const page of client.news({ q: 'news', paginate: true, maxPages: 5 })) {
  console.log(page.results.length, 'articles');
}
```

`scroll` and `paginate` are mutually exclusive. With `paginate: true` a news or
count method returns an `AsyncGenerator`; otherwise it returns a `Promise`.

`maxResult` caps the merged `results` (articles, or count buckets) and
`maxPages` the number of pages. A call without one (or with `null`) uses the
client default; when that is unset or `null` too, there is no cap. Any other
value that is not a positive whole number is rejected with a
`NewsdataValidationError` before any request.

### Raw query

```js
await client.news({ rawQuery: 'q=bitcoin&country=us&language=en' });
```

`rawQuery` is mutually exclusive with all other parameters and is validated
against the endpoint's allowed keys; for the v1 count endpoints it must also
carry `from_date` and `to_date`.

## Real-time news (WebSocket)

The real-time service is part of API v2. Register a query first — the returned
`registration_id` identifies it from then on:

```js
import { NewsDataApiClient, NewsDataApiWebSocket } from 'newsdata-nodejs-client';

const client = new NewsDataApiClient('YOUR_API_KEY');
const ws = new NewsDataApiWebSocket(client);

const { results } = await ws.websocketRegisterNews({ q: 'bitcoin', language: 'en' });
const registrationId = results.registration_id;
```

`websocketRegisterNews` takes the same filter parameters as `news()`, under the
same names (`q`, `q_in_title`, `country`, `exclude_country`, `source_url`,
`content`, `exclude_field`, `timezone`, …) — the date, paging and sorting
filters, `id` and `url` don't apply to a standing query.

For financial-market news, `websocketRegisterMarket` takes the filters of
`market()` the same way — `market_id` included (listing ids such as
`aapl-us-vy`); `category`, `exclude_category` and `region` are not accepted and
reject with a `NewsdataValidationError` before any request. It needs market
access on your plan; without it the server answers 403, which rejects with a
`NewsdataAuthError`:

```js
const { results } = await ws.websocketRegisterMarket({ market_id: ['aapl-us-vy', 'msft-us-vy'] });
```

The original `websocketRegister` still registers a news query exactly as
`websocketRegisterNews` does, but it is deprecated: the first call in a process
emits a `DeprecationWarning` (code `NEWSDATA_WEBSOCKET_REGISTER`), and it will
be removed in a future release.

Registering an identical query twice rejects with a `NewsdataApiError` whose
`statusCode` is 409; the existing id is at
`err.responseBody.results.registration_id`.

`websocketFetch()` lists every registered query: `results` is an array with one
entry per query, carrying its `registration_id`, its `stream_type` (`news` or
`market`), the filters it was registered with (`query`), how many devices are
streaming it now (`active_clients`) and when one last connected (`last_used`,
UTC). `websocketDelete(id)` removes one.
Once every registration the plan allows is in use, registering another rejects
with a 429 `NewsdataRateLimitError` carrying the code
`RegistrationLimitExceeded`; it is not retried, since only deleting a
registration frees a slot.

Then stream. Each response has `status`, `total_results` and `results` keys, and
its articles carry the same v2 layout as `news()` results — or as `market()`
results for a market registration, with `market_id` and `ticker` and no
`category` or `ai.region` (`id`, `url`, `published_at`, …, with related fields
grouped under `media`, `source` and `ai`); the registration's `exclude_field`
and `timezone` apply to them:

```js
for await (const response of ws.stream(registrationId)) {
  for (const article of response.results) {
    console.log(article.title, '-', article.url);
  }
}
```

Break out of the loop to stop; the connection closes either way. `ws.close()`
ends an in-flight stream from outside the loop — at once, even while it is
waiting to reconnect.

Transient drops (network errors, server restarts, abnormal closes) are
reconnected automatically with a capped exponential backoff. Pass
`reconnect: false` to stop on the first disconnect instead. A permanent
rejection — bad API key or unknown
`registration_id`, missing market access (for a market registration),
exhausted API credits, or too many simultaneous devices — throws
`NewsdataWebSocketAuthError` and is **not** retried.

When it refuses a connection, the server accepts the handshake, sends one error
response — `{"status":"error","results":{"message":"…","code":"…"}}` — and
closes. The stream never yields that response: it becomes the thrown error,
whose `message` is the server's explanation, `code` its error code and
`responseBody` the whole response. Close code **1008** is permanent; its reason
is the bare code: `Unauthorized` or `InvalidRequest` (bad key, unknown
`registration_id`, or no market access for a market registration),
`ApiLimitExceeded` or `ApiKeyLimitExceeded` (credits used
up), `DeviceLimitExceeded` (more than 5 devices on one `registration_id`).
Every other close code — `1011` (server error) and `1013` (the client read too
slowly) included — is transient and reconnects; with `reconnect: false` it
throws `NewsdataWebSocketError` carrying the server's message.

**Each delivered article consumes 1 API credit per connected device.**

Catch it like any other client error:

```js
import {
  NewsdataWebSocketAuthError,
  NewsdataWebSocketError,
} from 'newsdata-nodejs-client';

try {
  for await (const response of ws.stream(registrationId)) {
    // ...
  }
} catch (err) {
  if (err instanceof NewsdataWebSocketAuthError) console.error(`rejected (${err.code}):`, err.message);
  else if (err instanceof NewsdataWebSocketError) console.error('stream error:', err.message);
  else throw err;
}
```

All connection options are optional:

```js
const ws = new NewsDataApiWebSocket(client, {
  // Production default; change it only for a staging or self-hosted server.
  baseUrl: 'wss://ws.newsdata.io/ws/event',
  reconnect: true,          // auto-reconnect on transient drops; default true
  reconnectDelay: 1000,     // ms before the first reconnect (doubles each retry)
  reconnectDelayMax: 30000, // cap on the reconnect delay
  openTimeout: 10000,       // ms to wait for the opening handshake
  WebSocket: undefined,     // override the implementation (default: global WebSocket)
});
```

> **Node 22+.** Streaming uses the global `WebSocket`, which Node ships from
> v22. To use another implementation, pass it as the `WebSocket` option — for
> the `ws` package, `import WebSocket from 'ws';` then
> `new NewsDataApiWebSocket(client, { WebSocket })`.
>
> Node's global `WebSocket` does not expose the handshake HTTP status, so a
> handshake that fails before the connection opens — a proxy answering 401 or
> 403, say — shows up as close code 1006 and is retried as a transient failure.

Runnable example: [`examples/websocket.js`](examples/websocket.js).

## Client-side validation

Before any request is sent, parameters are validated and normalized. The
returned promise rejects with a `NewsdataValidationError` (without spending API
quota; with `paginate: true` the first iteration throws it — a client method
never throws synchronously) when:

- a parameter is not accepted by that endpoint;
- mutually-exclusive parameters are set together — `q`/`q_in_title`/`q_in_meta`,
  `country`/`exclude_country`, `category`/`exclude_category`,
  `language`/`exclude_language`, `source_url`/`exclude_source_url` (the v1
  names are grouped the same way, with
  `domain`/`domainurl`/`excludedomain`/`excludedomainurl` as one group);
- `size` is outside 1–50;
- the `maxResult` cap of a `scroll` call or the `maxPages` cap of a `paginate`
  call is set but not a positive whole number;
- `sentiment_score` is not a finite number (`NaN` and `Infinity` are
  rejected) or is set without `sentiment`;
- a v1 count method (`countApi`, `cryptoCountApi`, `marketCountApi`) is missing
  `from_date` or `to_date`; on the v2 count methods both are optional.

Booleans (`content`, `image`, `video`, `remove_duplicate`; v1 `full_content`
and `removeduplicate`) are coerced to `1` / `0`.

## Error handling

```js
import {
  NewsdataValidationError,
  NewsdataAuthError,
  NewsdataRateLimitError,
  NewsdataApiError,
  NewsdataNetworkError,
} from 'newsdata-nodejs-client';

try {
  await client.news({ q: 'news' });
} catch (err) {
  if (err instanceof NewsdataValidationError) {/* err.param */}
  else if (err instanceof NewsdataAuthError) {/* 401 / 403 */}
  else if (err instanceof NewsdataRateLimitError) {/* err.retryAfter */}
  else if (err instanceof NewsdataApiError) {/* err.statusCode, err.responseBody */}
  else if (err instanceof NewsdataNetworkError) {/* err.cause */}
}
```

Hierarchy:

```
NewsdataError                       (catch-all base)
├── NewsdataValidationError         (.param)
├── NewsdataApiError                (.statusCode, .responseBody)
│   ├── NewsdataAuthError           (401 / 403)
│   ├── NewsdataRateLimitError      (429; .retryAfter)
│   │   ├── NewsdataApiLimitExceededError      (account credits gone)
│   │   └── NewsdataApiKeyLimitExceededError   (this key's cap gone)
│   │   (RegistrationLimitExceeded stays on NewsdataRateLimitError —
│   │    real-time registration slots, not credits)
│   └── NewsdataServerError         (5xx)
├── NewsdataNetworkError            (.cause)
└── NewsdataWebSocketError          (real-time stream)
    └── NewsdataWebSocketAuthError  (policy-violation close 1008)
```

## Configuration

```js
const client = new NewsDataApiClient(apiKey, {
  timeout: 30_000,          // per-request, ms
  maxRetries: 5,            // total attempts (1 = no retry)
  retryBackoff: 2_000,      // base backoff, ms (exponential)
  retryBackoffMax: 60_000,  // cap on a single backoff, ms
  paginationDelay: 1_000,   // delay between pages, ms
  maxResult: null,          // default cap for scroll mode
  maxPages: null,           // default cap for paginate mode
  includeHeaders: false,    // attach responseHeaders to results
  baseUrl: undefined,       // API root, no version segment; staging/proxy
  fetch: undefined,         // inject a custom fetch
  logger: console,          // optional { debug, info, warn }; API key is redacted
});
```

`baseUrl` is the API root **without** a version segment; the default is
`https://newsdata.io/api` and the client adds `/2/…` or `/1/…` itself. Before
0.3.0 it included the version (`https://newsdata.io/api/1/`), so drop the
trailing `/1/` if you override it.

Retries cover network errors, HTTP 429, and 5xx. `timeout` covers the whole
request, reading the response body included. A 429 waits for its `Retry-After`
(integer seconds or HTTP-date) plus one second; without the header, backoff is
exponential. When `Retry-After` is longer than `retryBackoffMax`, the call
rejects at once with `NewsdataRateLimitError` and `retryAfter` set (seconds),
leaving the wait to you. Auth and other 4xx errors are never retried.

A 429 that waiting cannot fix is never retried.
`NewsdataApiLimitExceededError` means the account's whole credit pool is
exhausted, `NewsdataApiKeyLimitExceededError` means this one key hit its own
cap while the account may still have credits; both subclass
`NewsdataRateLimitError`, so existing `catch` blocks keep working.
`RegistrationLimitExceeded` is also never retried, but keeps the plain
`NewsdataRateLimitError` class — it is about real-time registration slots, not
credits, and is fixed by deleting a registration.

## Development

```bash
npm test        # node --test, runs offline (no API key required)
```

## Related libraries

Official Newsdata.io clients across languages and runtimes:

- **Python** — [newsdataapi/python-client](https://github.com/newsdataapi/python-client) ([PyPI](https://pypi.org/project/newsdataapi/))
- **React (hooks)** — [newsdataapi/newsdata-reactjs-client](https://github.com/newsdataapi/newsdata-reactjs-client) ([npm](https://www.npmjs.com/package/newsdataapi))
- **PHP** — [newsdataapi/php-client](https://github.com/newsdataapi/php-client) ([Packagist](https://packagist.org/packages/newsdataio/newsdataapi))
- **Java** — [newsdataapi/newsdata-java-sdk](https://github.com/newsdataapi/newsdata-java-sdk) ([Maven Central](https://central.sonatype.com/artifact/io.newsdata/newsdataapi))
- **.NET** — [newsdataapi/newsdata-dotnet-sdk](https://github.com/newsdataapi/newsdata-dotnet-sdk) ([NuGet](https://www.nuget.org/packages/Newsdata.Api/))
- **Go** — [newsdataapi/newsdata-go-client](https://github.com/newsdataapi/newsdata-go-client) ([pkg.go.dev](https://pkg.go.dev/github.com/newsdataapi/newsdata-go-client))
- **Dart / Flutter** — [newsdataapi/newsdata-flutter-client](https://github.com/newsdataapi/newsdata-flutter-client) ([pub.dev](https://pub.dev/packages/newsdataapi))
- **MCP Server (AI assistants)** — [newsdataapi/newsdata.io-mcp](https://github.com/newsdataapi/newsdata.io-mcp) ([PyPI](https://pypi.org/project/newsdata-mcp/))

Also see [free news datasets](https://github.com/newsdataapi/newsdata.io-free-datasets) for ML / NLP work.

## License

[MIT](./LICENSE)
