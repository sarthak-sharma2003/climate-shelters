# Kafka shelter-activation pipeline: plan

Status: planned, not built yet. This file is the spec to build from.

## What it fixes

How the page works today:

- Every open copy of the page fetches conditions itself: 4 requests to Environment Canada and Open-Meteo when it loads, then 4 more every 15 minutes (`loadNow` in `index.html`). Every `current_conditions` call to the MCP server makes 3 more (`mcp/worker.mjs`). The busiest days for the page (a cold snap, a heat wave, smoke) are when all those calls pile onto the upstream services, and each visitor gets whatever their own call returned.
- Nothing is kept. Once a warning ends, there is no record of when it started, when it ended, or which places were confirmed for it. A question like "during the January cold warning, were there nights with no warm place open in Ardrossan?" cannot be answered.

What changes:

- One ingester polls the sources and publishes what it sees to Kafka. The page and the MCP server read one status file instead of each calling upstream.
- Every alert version stays on a topic that is never deleted, so any day can be replayed and rebuilt.
- A Kafka Streams app joins live alerts with the shelter list and publishes which places are activated for which need.

On scale: one county has about 20 places and a few alerts a week. A cron job and a JSON file could do the polling. Kafka is here for the replayable history, for several readers of the same events (status feed, history, dispatcher push), and because the design extends to other municipalities by adding regions: Environment Canada covers the whole country.

## Design

```
Environment Canada alerts ─┐
Environment Canada AQHI    ├─> ingester (Java) ─> conditions.alerts    key: region   never deleted
Open-Meteo temperature    ─┘                   └─> conditions.readings  key: region   30 days

shelters.json ─> seeder (Java) ─> shelters.status   key: place id   compacted

activations app (Kafka Streams):
  conditions.alerts ─> LiveAlerts processor ─> live alerts per region (table)
  shelters.status   ─> group by region      ─> places per region (table)
  join on region    ─> shelter.activations   key: region   compacted

readers (consumer groups):
  status-feed  -> status.json, served by the existing Cloudflare Worker
  history      -> replays conditions.alerts from offset 0 for after-action reports
  dispatch     -> pushes changes to dispatchers over WebSockets (phase 4)
```

### Topics

| Topic | Key | Cleanup | Why |
|---|---|---|---|
| `conditions.alerts` | region | delete, `retention.ms=-1` | Every alert version, in order per region. It is the history, so it is never compacted. |
| `conditions.readings` | region | delete, 30 days | Temperature and air quality readings for the status feed. |
| `shelters.status` | place id | compact | One record per place; the newest wins. A same-day closure becomes a new record for that place instead of an edit to `places.js`. |
| `shelter.activations` | region | compact | The current activation state per region: for each need, whether it is active, the alerts behind it and the places confirmed for it. |

Region is `strathcona` for now: the bounding box and the Sherwood Park point the page already checks alerts against.

### Why these keys

- The join and the expiry check need all of a region's alerts in one place. Keying `conditions.alerts` by region puts them on one partition, so no repartition step is needed, and every version of one alert (issued, updated, ended) stays in order.
- `shelters.status` is keyed by place id because it is a table of places. The Streams app regroups it by region, so both sides of the join are co-partitioned by region.
- Parallelism grows with the number of regions. One county means one active partition, which is fine at this volume.

### Delivery and correctness

- Producers: idempotence on (the default) and `acks=all`. Idempotence stops duplicates caused by producer retries. It does not stop the ingester from seeing the same alert on every poll, so the ingester skips an alert whose content matches the last version it sent. That memory is lost on restart, so the first poll after a restart re-sends once. That is harmless because the reader below is idempotent.
- LiveAlerts processor: a state store of alert id to latest version. A record older than the stored one (by publication time) is ignored, so out-of-order delivery converges. A duplicate changes nothing. An "ended" record marks the alert ended instead of deleting it, and the marker is kept until the alert's expiration time; otherwise a late, older "issued" record would bring the alert back.
- Expiry: an alert can lapse at its expiration time with no "ended" record. A wall-clock punctuator runs every minute, drops expired alerts and old "ended" markers, and emits the new state. It uses wall-clock time because stream time only moves when new records arrive, and on a quiet day none do.
- Activations app: `processing.guarantee=exactly_once_v2`, so the output records and the input offsets commit together.
- Same rules as the page: an alert maps to a need with the patterns in `suggestNeed` (`finder.js`). A shared fixture file of alert names and expected needs is checked by both `finder.test.js` and the Java tests, so the page and the pipeline cannot drift apart. The page's reading thresholds (AQHI 7, feels-like -15 and 29) stay in the page for now.
- Open/closed stays in `finder.js`. An activation lists the places confirmed for a need; the page and the MCP server still work out which are open at the moment, as they do today.

### Where things run

- Local and CI: `docker compose` with the `apache/kafka` image (KRaft, one node).
- status.json: the existing Cloudflare Worker gets a KV namespace. The status-feed consumer writes to it, the Worker serves `GET /status.json`, and `current_conditions` reads it. The page uses status.json and falls back to calling the sources itself if the file is missing or more than 30 minutes old, so a pipeline outage never blanks the page.
- Broker and Java apps in production: decide after phase 1 works locally (Confluent Cloud, or one small VM running the compose file). Until it runs somewhere, it is described as built, not deployed.

### Stack

Java 21, Gradle, `kafka-clients`, `kafka-streams`, Jackson. Tests: `TopologyTestDriver` for the topology (no broker), Testcontainers for the end-to-end run. A Java job is added to `.github/workflows/check.yml`.

## Phases

1. **Ingest and history.** Compose file, ingester, `conditions.alerts` and `conditions.readings`. Done when replaying `conditions.alerts` from offset 0 prints every alert version in order, and a Testcontainers test covers the poll, dedupe and publish loop.
2. **Activations.** Seeder for `shelters.status` (first add each place's `id` to `shelters.json` in `build-feed.js`; the feed has no ids yet), the Streams app, `TopologyTestDriver` tests for the join, duplicates, out-of-order versions and expiry (advance wall-clock time), plus the shared need fixture.
3. **Status feed.** status-feed consumer, KV namespace, `GET /status.json`, page and MCP reading it with the fallback.
4. **Dispatcher push (optional).** A consumer of `shelter.activations` that pushes changes to dispatchers over WebSockets; staff closures published as `shelters.status` records.

## Numbers to measure

Only measured numbers go on the resume.

- Delay from an alert's publication time to its activation record: p50 and p99.
- Time to rebuild all state by replaying from offset 0.
- Upstream calls. Before: 4 per open page per 15 minutes, plus 3 per MCP call. After: 4 per poll in total, whatever the number of visitors. This is arithmetic from the code, not a measurement.

## Questions to be ready for

- Why Kafka for 20 shelters?
- Why key alerts by region and not by alert id?
- Why is the history topic never compacted, while the state topics are?
- What happens if the Streams app crashes after reading an alert but before writing the activation?
- What if an "ended" record arrives before the "issued" one?
- Why wall-clock punctuation and not stream time?
- What breaks when a second region is added, and what doesn't?
