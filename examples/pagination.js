import { NewsDataApiClient, NewsdataError } from '../src/index.js';

try {
  const client = new NewsDataApiClient(process.env.NEWSDATA_API_KEY);

  // 1. scroll: follow next_page cursors and get one merged result.
  const merged = await client.news({ q: 'news', scroll: true, maxResult: 200 });
  console.log('merged results:', merged.results.length);

  // 2. paginate: iterate one response per page (async generator).
  let page = 0;
  for await (const res of client.news({ q: 'news', paginate: true, maxPages: 5 })) {
    console.log(`page ${++page}:`, res.results.length, 'articles');
  }
} catch (err) {
  if (err instanceof NewsdataError) console.error('Request failed:', err.message);
  else throw err;
  process.exit(1);
}
