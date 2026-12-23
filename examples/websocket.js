// Real-time news streaming.
//
//   NEWSDATA_API_KEY=<your key> node examples/websocket.js
//
// Requires Node 22+ for the global WebSocket.
//
// Articles are matched by a registered query. If NEWSDATA_REGISTRATION_ID is
// set, that query is streamed directly; otherwise the example registers a demo
// query first and prints the resulting registration_id so you can reuse it on
// the next run — or remove it later with websocketDelete(). The demo query is
// a news query (q="pizza"); set NEWSDATA_WS_TYPE=market for a financial-market
// query instead (market_id aapl-us-vy and msft-us-vy, which needs market
// access on your plan). Market articles also carry the tickers they mention.

import {
  NewsDataApiClient,
  NewsDataApiWebSocket,
  NewsdataApiError,
  NewsdataWebSocketAuthError,
} from '../src/index.js';

const apiKey = process.env.NEWSDATA_API_KEY;
if (!apiKey) {
  console.error('Set NEWSDATA_API_KEY in your environment before running this example.');
  process.exit(1);
}

const DEMO_MARKET_IDS = ['aapl-us-vy', 'msft-us-vy']; // Apple and Microsoft listings

const client = new NewsDataApiClient(apiKey);
const ws = new NewsDataApiWebSocket(client);

/**
 * Register the demo query — a market query when NEWSDATA_WS_TYPE=market,
 * otherwise q="pizza" — and return its registration_id. Registering an
 * identical query again answers HTTP 409 with the existing id in the response
 * body — reuse it instead of failing.
 */
async function registerDemoQuery() {
  try {
    let query;
    let response;
    if (process.env.NEWSDATA_WS_TYPE === 'market') {
      query = `market_id=${DEMO_MARKET_IDS.join(',')}`;
      response = await ws.websocketRegisterMarket({ market_id: DEMO_MARKET_IDS });
    } else {
      query = 'q="pizza"';
      response = await ws.websocketRegisterNews({ q: 'pizza' });
    }
    const { results } = response;
    console.log(`registered demo query ${query} -> ${results.registration_id}`);
    return results.registration_id;
  } catch (err) {
    if (err instanceof NewsdataApiError && err.statusCode === 409) {
      const existing = err.responseBody?.results?.registration_id;
      if (existing) {
        console.log(`query already registered; reusing ${existing}`);
        return existing;
      }
    }
    throw err;
  }
}

const registrationId = process.env.NEWSDATA_REGISTRATION_ID ?? await registerDemoQuery();

// Stop cleanly on Ctrl-C.
process.on('SIGINT', () => {
  console.log('\nstopping');
  ws.close();
});

console.log(`streaming ${registrationId} — Ctrl-C to stop`);

try {
  for await (const response of ws.stream(registrationId)) {
    for (const article of response.results ?? []) {
      // market articles also list the tickers they mention
      const tickers = Array.isArray(article.ticker) && article.ticker.length
        ? `[${article.ticker.join(', ')}] `
        : '';
      console.log(`${tickers}${article.title} - ${article.url}`);
    }
  }
} catch (err) {
  // A refusal is never yielded as news: the server's explanation arrives
  // here, with its code (Unauthorized, ApiLimitExceeded, DeviceLimitExceeded, …),
  // also when a market query's plan has no market access.
  if (err instanceof NewsdataWebSocketAuthError) {
    console.error(`rejected (${err.code}): ${err.message}`);
    process.exit(1);
  }
  throw err;
}
