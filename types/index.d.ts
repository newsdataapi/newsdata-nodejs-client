// Type definitions for newsdata-nodejs-client.

export type ParamValue = string | number | boolean | Array<string | number>;

/** Endpoint parameters: API filters plus client-side control keys. */
export interface EndpointParams {
  [key: string]: ParamValue | undefined;
  /** Pass a raw query string or full URL verbatim; exclusive with all others. */
  rawQuery?: string;
  /**
   * Follow next_page (v2) / nextPage (v1) cursors and resolve to one merged
   * response.
   */
  scroll?: boolean;
  /** Return an async iterator that yields one response per page. */
  paginate?: boolean;
  /** Cap on merged results in scroll mode. */
  maxResult?: number;
  /** Cap on pages yielded in paginate mode. */
  maxPages?: number;
}

export interface NewsdataResponse {
  status?: string;
  /** v1 total; v2 answers with `total_results`. */
  totalResults?: number;
  results?: unknown;
  /** v1 cursor; v2 answers with `next_page`. */
  nextPage?: string | null;
  /** v2 total. */
  total_results?: number;
  /** v2 cursor. */
  next_page?: string | null;
  responseHeaders?: Record<string, string>;
  aggregate?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ClientOptions {
  /** API root without a version segment; default https://newsdata.io/api */
  baseUrl?: string;
  /** Per-request timeout in ms, reading the response body included. */
  timeout?: number;
  maxRetries?: number;
  retryBackoff?: number;
  /**
   * Cap on a single backoff, in ms (default 60 000). A 429 whose Retry-After
   * is longer rejects at once with `NewsdataRateLimitError` (`retryAfter`
   * set); a shorter one is waited out, plus one second.
   */
  retryBackoffMax?: number;
  paginationDelay?: number;
  maxResult?: number;
  maxPages?: number;
  includeHeaders?: boolean;
  fetch?: typeof fetch;
  logger?: {
    debug?: (msg: string) => void;
    info?: (msg: string) => void;
    warn?: (msg: string) => void;
  };
}

/** `paginate: true`: the call returns an async generator, one response per page. */
type PaginateParams = EndpointParams & { paginate: true };
/** A single request or `scroll: true`: the call returns a promise. */
type SingleParams = EndpointParams & { paginate?: false };
type PageGenerator = AsyncGenerator<NewsdataResponse, void, unknown>;
/** When `paginate` is only known at runtime. */
type EndpointResult = Promise<NewsdataResponse> | PageGenerator;

/**
 * Endpoint methods return a `Promise<NewsdataResponse>` for single and
 * `scroll: true` calls, and an `AsyncGenerator<NewsdataResponse>` when
 * `paginate: true`. Validation errors reject the promise (or are thrown by
 * the generator's first `next()`); they are never thrown synchronously.
 */
export class NewsDataApiClient {
  constructor(apiKey: string, options?: ClientOptions);
  latestApi(params: PaginateParams): PageGenerator;
  latestApi(params?: SingleParams): Promise<NewsdataResponse>;
  latestApi(params?: EndpointParams): EndpointResult;
  archiveApi(params: PaginateParams): PageGenerator;
  archiveApi(params?: SingleParams): Promise<NewsdataResponse>;
  archiveApi(params?: EndpointParams): EndpointResult;
  cryptoApi(params: PaginateParams): PageGenerator;
  cryptoApi(params?: SingleParams): Promise<NewsdataResponse>;
  cryptoApi(params?: EndpointParams): EndpointResult;
  marketApi(params: PaginateParams): PageGenerator;
  marketApi(params?: SingleParams): Promise<NewsdataResponse>;
  marketApi(params?: EndpointParams): EndpointResult;
  countApi(params: PaginateParams): PageGenerator;
  countApi(params?: SingleParams): Promise<NewsdataResponse>;
  countApi(params?: EndpointParams): EndpointResult;
  cryptoCountApi(params: PaginateParams): PageGenerator;
  cryptoCountApi(params?: SingleParams): Promise<NewsdataResponse>;
  cryptoCountApi(params?: EndpointParams): EndpointResult;
  marketCountApi(params: PaginateParams): PageGenerator;
  marketCountApi(params?: SingleParams): Promise<NewsdataResponse>;
  marketCountApi(params?: EndpointParams): EndpointResult;
  /**
   * List available news sources. GET /1/sources
   * Single-page endpoint: scroll and paginate are not supported and reject
   * with NewsdataValidationError.
   */
  sourcesApi(params?: EndpointParams): Promise<NewsdataResponse>;

  /**
   * v2 endpoints. The filter vocabulary is snake_case (`q_in_title`,
   * `exclude_country`, `source_priority`, `content`, `remove_duplicate`, …)
   * and `source_url` / `exclude_source_url` replace the four domain filters.
   */
  news(params: PaginateParams): PageGenerator;
  news(params?: SingleParams): Promise<NewsdataResponse>;
  news(params?: EndpointParams): EndpointResult;
  market(params: PaginateParams): PageGenerator;
  market(params?: SingleParams): Promise<NewsdataResponse>;
  market(params?: EndpointParams): EndpointResult;
  crypto(params: PaginateParams): PageGenerator;
  crypto(params?: SingleParams): Promise<NewsdataResponse>;
  crypto(params?: EndpointParams): EndpointResult;
  countNews(params: PaginateParams): PageGenerator;
  countNews(params?: SingleParams): Promise<NewsdataResponse>;
  countNews(params?: EndpointParams): EndpointResult;
  countMarket(params: PaginateParams): PageGenerator;
  countMarket(params?: SingleParams): Promise<NewsdataResponse>;
  countMarket(params?: EndpointParams): EndpointResult;
  countCrypto(params: PaginateParams): PageGenerator;
  countCrypto(params?: SingleParams): Promise<NewsdataResponse>;
  countCrypto(params?: EndpointParams): EndpointResult;
  /**
   * List available news sources. GET /2/sources
   * Single-page endpoint: scroll and paginate are not supported and reject
   * with NewsdataValidationError.
   */
  sources(params?: EndpointParams): Promise<NewsdataResponse>;

  /**
   * Register a real-time WebSocket query for news.
   * POST /2/websocket/register/news
   * The real-time service is v2 only, so this takes the v2 filter names of
   * `news()`. scroll and paginate are not supported and reject with
   * NewsdataValidationError.
   */
  websocketRegisterNews(params?: EndpointParams): Promise<NewsdataResponse>;
  /**
   * Register a real-time WebSocket query for financial-market news.
   * POST /2/websocket/register/market
   * Needs market access on the plan (otherwise the server answers 403, which
   * rejects with NewsdataAuthError). Takes the v2 filter names of `market()`,
   * `market_id` included; `category`, `exclude_category` and `region` reject
   * with NewsdataValidationError before any request, as do scroll and
   * paginate. Streamed articles carry `market_id` and `ticker`.
   */
  websocketRegisterMarket(params?: EndpointParams): Promise<NewsdataResponse>;
  /**
   * Register a real-time WebSocket query for news, exactly as
   * `websocketRegisterNews` does.
   * @deprecated Use websocketRegisterNews() instead, or
   *   websocketRegisterMarket() for market news. websocketRegister will be
   *   removed in a future release.
   */
  websocketRegister(params?: EndpointParams): Promise<NewsdataResponse>;
  /** List the account's registered real-time queries. GET /2/websocket/fetch */
  websocketFetch(): Promise<NewsdataResponse>;
  /** Delete a registered real-time query. DELETE /2/websocket/delete */
  websocketDelete(registrationId: string): Promise<NewsdataResponse>;
}

export interface WebSocketOptions {
  /** WebSocket endpoint; defaults to wss://ws.newsdata.io/ws/event. */
  baseUrl?: string;
  /** Reconnect automatically on transient drops. Default true. */
  reconnect?: boolean;
  /** Milliseconds before the first reconnect; doubles after each failure. */
  reconnectDelay?: number;
  /** Upper bound on the reconnect delay, in milliseconds. */
  reconnectDelayMax?: number;
  /** Milliseconds to wait for the opening handshake. */
  openTimeout?: number;
  /** WebSocket implementation; defaults to the global one (Node 22+). */
  WebSocket?: new (url: string) => unknown;
}

/**
 * NewsData.io real-time WebSocket service: registers, lists, and deletes the
 * account's real-time queries, and streams the responses for one of them.
 */
export class NewsDataApiWebSocket {
  constructor(client: NewsDataApiClient, options?: WebSocketOptions);

  /**
   * Register a real-time news query. scroll and paginate are not supported;
   * setting either rejects with `NewsdataValidationError` before any request.
   */
  websocketRegisterNews(params?: EndpointParams): Promise<NewsdataResponse>;
  /**
   * Register a real-time financial-market query; needs market access on the
   * plan. Takes `market_id`; `category`, `exclude_category`, `region`, scroll
   * and paginate reject with `NewsdataValidationError` before any request.
   */
  websocketRegisterMarket(params?: EndpointParams): Promise<NewsdataResponse>;
  /**
   * Register a real-time news query, exactly as `websocketRegisterNews` does.
   * @deprecated Use websocketRegisterNews() instead, or
   *   websocketRegisterMarket() for market news. websocketRegister will be
   *   removed in a future release.
   */
  websocketRegister(params?: EndpointParams): Promise<NewsdataResponse>;
  /** List the account's registered real-time queries. */
  websocketFetch(): Promise<NewsdataResponse>;
  /** Delete a registered real-time query. */
  websocketDelete(registrationId: string): Promise<NewsdataResponse>;

  /** Yield each response for `registrationId` as it arrives. */
  stream(registrationId: string): AsyncGenerator<NewsdataResponse, void, unknown>;

  /** Close the active connection, ending any in-flight `stream()`. */
  close(): void;
}

export function redactApiKey(url: string): string;
export function validateParams(
  endpoint: string,
  params?: Record<string, unknown>,
  rawQuery?: string | null,
): Record<string, string>;

export class NewsdataError extends Error {}
export class NewsdataValidationError extends NewsdataError {
  param: string | null;
}
export class NewsdataApiError extends NewsdataError {
  statusCode: number | null;
  responseBody: object | null;
}
export class NewsdataAuthError extends NewsdataApiError {}
export class NewsdataRateLimitError extends NewsdataApiError {
  retryAfter: number | null;
}
/** The account's whole pool of API credits is exhausted. */
export class NewsdataApiLimitExceededError extends NewsdataRateLimitError {}
/** This one API key's own credit cap is exhausted. */
export class NewsdataApiKeyLimitExceededError extends NewsdataRateLimitError {}
export class NewsdataServerError extends NewsdataApiError {}
export class NewsdataNetworkError extends NewsdataError {
  cause?: Error;
}
export class NewsdataWebSocketError extends NewsdataError {
  cause?: Error;
  /**
   * The error response the server sent before closing
   * (`{ status: 'error', results: { message, code } }`), or null.
   */
  responseBody: object | null;
  /** The server's error code, e.g. 'Unauthorized' or 'ServerError', or null. */
  code: string | null;
}
/** A permanent rejection (close 1008); `message` is the server's explanation. */
export class NewsdataWebSocketAuthError extends NewsdataWebSocketError {}

/** Static configuration: base URLs, endpoint paths, defaults and filter sets. */
export const constants: {
  BASE_URL: string;
  ENDPOINTS: Record<string, string>;
  FILTERS: Record<string, string[]>;
  BOOL_PARAMS: readonly string[];
  INT_PARAMS: readonly string[];
  FLOAT_PARAMS: readonly string[];
  MUTEX_GROUPS: readonly (readonly string[])[];
  REQUIRES_DATE_RANGE: readonly string[];
  SIZE_MIN: number;
  SIZE_MAX: number;
  [key: string]: unknown;
};

export as namespace newsdata;
