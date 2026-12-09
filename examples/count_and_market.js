import {
  NewsDataApiClient,
  NewsdataValidationError,
  NewsdataAuthError,
  NewsdataRateLimitError,
  NewsdataApiError,
  NewsdataNetworkError,
} from '../src/index.js';

try {
  const client = new NewsDataApiClient(process.env.NEWSDATA_API_KEY);

  // Market / financial news. market_id takes a listing id (aapl-us-vy), not a
  // bare ticker; each article's market_id field lists the ids it mentions.
  const market = await client.market({ q: 'apple', market_id: 'aapl-us-vy' });
  console.log('market articles:', market.results.length);

  // v2 count: the date range is optional; interval groups the counts by day.
  const dates = { from_date: '2024-01-01', to_date: '2024-01-31', interval: 'day' };
  const counts = await client.countNews({ ...dates, q: 'election' });
  console.log('count buckets:', counts.results);
} catch (err) {
  if (err instanceof NewsdataValidationError) console.error(`Invalid param (${err.param}):`, err.message);
  else if (err instanceof NewsdataAuthError) console.error('Auth failed:', err.statusCode);
  else if (err instanceof NewsdataRateLimitError) console.error('Rate limited; retry after', err.retryAfter, 's');
  else if (err instanceof NewsdataApiError) console.error('API error', err.statusCode, err.message);
  else if (err instanceof NewsdataNetworkError) console.error('Network failure:', err.message);
  else throw err;
  process.exit(1);
}
