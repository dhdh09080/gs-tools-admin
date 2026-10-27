# PMX shared address and weather service

`GET /api/site-services` is the fixed-purpose public service used by the PMX Edge extension. The frontend has no Kakao/KMA credentials. Set `KAKAO_REST_API_KEY` and `KMA_SERVICE_KEY` as sensitive **production server environment variables**, then deploy. Never paste their values into source, client configuration, logs, or extension packages. Either encoded or decoded KMA keys are accepted; percent encoding is normalized once.

Actions:

- `status`: readiness booleans only; does not prove provider authorization.
- `location&q=address`: Kakao address search, whitelisted address and coordinates.
- `place&q=project-name`: Kakao keyword search, address candidates and coordinates. These are candidates, not a verified PMX address; users must select the correct site.
- `weather&latitude=...&longitude=...`: Korean KMA observation/forecast fields on the DFS grid. No arbitrary URLs, provider methods, user cookies, or request headers are proxied.

GET/OPTIONS only. The installed PMX extension origin is allowed; other browser origins are rejected. No-origin server GETs are public. All service results contain public location/weather data, never the provider keys. Upstream timeouts and fixed parameter limits apply; successful address/weather results use bounded CDN caching. The weather timestamp uses the existing PMX cutoff rules in Korean time.

Run `npm test` (Node 22+) for isolated provider fixtures. These tests make no real provider requests and do not submit feedback. Vercel deployment and actual provider authorization must be checked separately.

## Notes and feedback

The extension reads the existing Supabase `notices` and approved `releases` for program code `pmx` (plus all-program notices). Publish a notice with **PMX 리모콘** or **전체 프로그램** selected. Approved release changes also appear in the update feed. Future/expired notices and unapproved releases are excluded. The extension refreshes visible feeds every five minutes and when opened/refreshed.

Suggestions use the existing `feedback` inbox, `program_code=pmx`, with an anonymous minimal-return insert. A per-draft UUID permits unchanged retries without duplicate records; no public feedback SELECT, extra member, role, table, or RLS policy is introduced. The existing master/editor approval workflow remains unchanged.
