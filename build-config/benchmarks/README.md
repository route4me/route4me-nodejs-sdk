# Node.js startup measurements

This benchmark measures two operations separately: requiring the package through its declared Node.js entry point and constructing its first default client. The first factory call follows the measured import in the same child. Each observation uses a fresh Node.js process, a synthetic key and the repository's offline socket guard. It calls no SDK API method. The normal build and regression suite do not run the benchmark.

On an authorized, network-isolated Linux measurement worker, stage two package directories with their dependencies already installed. Run this script from the checkout containing the harness. Pass the exact source commit or verified registry integrity identifier for each directory. Keep the dependency lock or resolved dependency inventory, package integrity, harness revision, worker type and runtime settings alongside the output.

```sh
node build-config/benchmarks/startup.js "$BASELINE_DIR" "$BASELINE_REVISION" "$CANDIDATE_DIR" "$CANDIDATE_REVISION" 40 > startup.json
```

The runner alternates baseline-first and candidate-first pairs. Child processes receive an empty environment. The raw observations include elapsed and CPU time for each operation, CommonJS module-count growth, memory after construction and process-lifetime peak RSS. Elapsed-time summaries report the median and nearest-rank p95. Collect at least five independent batches and retain their raw observations to judge variability. With 20 to 40 samples per target, p95 is a coarse estimate.

The socket guard preloads Node's networking modules before timing starts. A sample fails if the SDK attempts a TCP or TLS connection, including attempts whose exceptions it catches. Network isolation at the worker level covers other network paths. On sample failure or timeout, the runner emits the failed pair and role, retains completed raw observations and exits unsuccessfully. Process launch time is excluded, and the operating system may cache files across samples. The memory snapshot includes Node and the harness and does not measure retained objects after garbage collection. For optimization decisions, compare a candidate against its exact unchanged parent with the same dependency versions. A published-release versus current-source comparison describes the users' upgrade path and can include intervening features.

[Baseline investigation](https://github.com/route4me/route4me-nodejs-sdk/issues/219) · [Startup investigation](https://github.com/route4me/route4me-nodejs-sdk/issues/225)

## Collection transformation workload

`collections.js` adds a manual workload for [#220](https://github.com/route4me/route4me-nodejs-sdk/issues/220).
It invokes existing SDK methods through each staged package's Node entry point:

| Scenario | Existing SDK path | Synthetic data |
| --- | --- | --- |
| `address-ids-mixed` | `AddressBook.list` → `search` → ID conversion and CSV preparation | Alternating integer IDs and decimal strings |
| `address-ids-edge` | The same address-book path | Ten-record cycles with duplicates, whitespace strings, explicit undefined, sparse holes, null, empty strings, invalid text and objects missing an ID |
| `route-resequence` | `Routes.resequence` → address-record mapping | Unique destination IDs with seeded sequence permutations and alternating integer/string sequence values |

Every scenario uses 1, 10, 100, 1,000 and 10,000 input records. The edge cycle is
fully represented at size 10 and above. Null and empty strings currently coerce
to zero in the existing address ID converter; this is a compatibility fixture,
not a recommendation to send those values to the API. Map keys cannot represent
duplicate route destination IDs, so duplicate preservation is exercised by the
address-book array scenario. Fixture seed defaults to 220.

The `AddressBook` V4 methods are marked deprecated in the SDK. They remain useful
here as existing conversion code to compare without transport; this workload
does not establish that the old service is available or recommend using it.

The harness replaces the resource's `_makeRequest` seam with an in-memory capture
before invoking the method. No RequestManager transport, serialization, response
hydration, callback or promise execution is measured. The socket guard is loaded
before the SDK; any attempted connection fails the child, even if the SDK catches
the exception. This workload never calls a provider or requires account data.

On a separately authorized, network-isolated Linux measurement worker, stage the
two built package directories and dependencies as described above. Run manually:

```sh
node build-config/benchmarks/collections.js "$BASELINE_DIR" "$BASELINE_REVISION" "$CANDIDATE_DIR" "$CANDIDATE_REVISION" 20 220 > collections.json
```

This command does not provision a worker or authorize spending. Do not invoke it
locally or from hosted regression CI. All harness files stay under the existing
npm-excluded `build-config/` directory. Import guards prevent the runner modules
from starting a measurement merely because they are required.

Each role/scenario/size observation gets a fresh process and an empty environment.
Baseline-first and candidate-first order alternates within each pair. The runner
uses 20 pairs by default (20–200 accepted), 100 warm-up calls, then
`max(10, ceil(10000 / inputRecords))` measured calls. It records fixture setup,
first-call, warm-up and repeated-call CPU/elapsed time separately; package import
and client construction are outside these timings. First call means the first
collection call in that child, not package cold start. Fixed warm-up counts do
not prove that V8 has finished optimizing the code.

Expected method/path/query/body, output order, duplicates, coercions and original
caller data are checked outside timed intervals after each phase. The harness
retains only the last captured request rather than a history of large requests.
Paired observations must produce the same expected request digest. A failed
child, timeout or paired check preserves completed observations and emits no
summary. A compatibility failure is not a performance result.

Raw output includes per-phase CPU/elapsed time, repeated mean time per operation,
CPU per input record, input-record throughput, output counts, captured preparation
counts, memory snapshots, process-lifetime peak RSS, Node/V8 versions and heap
limit. Summaries give median/nearest-rank p95 across independent child observations
and paired candidate-minus-baseline/percentage differences. Positive differences
mean greater cost. The p95 of repeated *batch means* is not individual-operation
tail latency; 20 samples also make p95 coarse. Zero CPU baselines are excluded
from percentage changes, with the contributing pair count retained.

Memory includes the loaded SDK, fixture, expected data, harness and last output;
peak RSS includes process startup and checks. Snapshots are not retained-memory
or allocation/GC profiles. Capture-call and loop overhead are included in the
operation timing. No event-loop-delay or traversal instrumentation is added.
The five sizes show broad scaling, not a doubling-series experiment. Payload-size,
order transformation, lookup, asynchronous and browser workloads remain open.
The declared Node 12.19 floor must be separately staged and authorized; this
source addition does not claim runtime-matrix coverage or any measured speedup.

Run at least five independent batches and retain raw observations, dependency
inventory/lock, exact package and harness identities, worker and runtime settings.
Predeclare decision thresholds and large-input limits before measuring. This
workload is one deliverable for #219/#220; measurements, profiling, optimization
decisions and the remaining workplan acceptance criteria remain outstanding.

## JSON request preparation workload

`json-serialization.js` contributes one workload to
[#222](https://github.com/route4me/route4me-nodejs-sdk/issues/222). It calls the
staged SDK's `Routes.update` method with synthetic data, retaining the real
RequestManager and SuperAgent JSON preparation. Only Node's `https.request` is
replaced with an in-memory byte sink. The socket guard remains active. Neither
a provider request nor account credentials are used.

On a separately authorized, network-isolated Linux measurement worker, stage
the two built SDK packages with matched dependency inventories. From the
checkout containing this harness, invoke:

```sh
node build-config/benchmarks/json-serialization.js "$BASELINE_DIR" "$BASELINE_REVISION" "$CANDIDATE_DIR" "$CANDIDATE_REVISION" 20 222 > json-serialization.json
```

As with the other workloads, this is manual-only. Do not run it locally or in
hosted regression CI. The command does not provision a worker or authorize
spending. The existing `build-config/` npm exclusion covers every harness file.
No SDK serializer, dependency or public interface is changed.

The seeded nested payloads have exact UTF-8 JSON sizes of 1,024, 102,400 and
10,485,760 bytes (1 KiB, 100 KiB and 10 MiB). They contain Unicode including
astral characters, quotes/newlines/backslashes, null, false, zero, empty strings,
empty arrays/objects, numeric-string IDs above the safe-integer limit, large
finite numbers and an undefined property that JSON omits. Destination records
fill the payload; a short ASCII padding field fills the remaining bytes. These
are serialization fixtures, not statements that the API accepts their values.

| Payload | Warm-up operations | Measured repeated operations |
| --- | ---: | ---: |
| 1 KiB | 20 | 100 |
| 100 KiB | 10 | 100 |
| 10 MiB | 1 | 3 |

Each fresh child also performs one separately recorded first call. These bounds
limit the largest child to five 10 MiB byte captures; they do not impose a
process-memory ceiling. Only the latest request is retained, with no capture
history. Fixed warm-up counts, especially one large call, do not establish JIT
stability. The child timeout remains 30 seconds. Worker runtime and memory
limits must be established separately before authorizing execution.

Each operation's CPU/wall interval starts before `Routes.update` and ends after
the SDK call returns with a complete synchronous byte capture. It includes SDK
request options, query/header setup, SuperAgent JSON preparation, timer/listener
setup, UTF-8 conversion and the fake sink's buffer allocation/copying. It is
**request preparation plus byte capture**, not isolated `JSON.stringify` time,
socket latency or complete request latency. Body chunks are checked against the
size limit before capture; a candidate producing different bytes fails instead
of yielding a successful comparison.

After timing stops, the fake delivers a small JSON response. The callback must
complete, and an event-loop turn is drained before the next operation. Synthetic
response delivery/parsing, callbacks, fixture generation, expected JSON,
assertions and digest calculation are outside the operation intervals. Repeated
timings sum individual preparation intervals, excluding the gaps used to process
responses. CPU/wall measurement and sink bookkeeping overhead remain included;
garbage collection may occur in either timed intervals or untimed gaps.

After each phase the child verifies the method, host, query placement,
content type, content length, exact body bytes, decoded JSON and caller-owned
input, including the undefined property. It checks the total native request
count and denies any TCP/TLS connection. Expected JSON is built outside timing;
the measured calls always enter through the SDK rather than invoking a
dependency serializer directly. Captured-body digests must match across each
baseline/candidate pair.

Raw output records setup/first/warm-up/repeated CPU and elapsed times, actual
serialized bytes, address count, CPU per byte, bytes per second, memory snapshots
including Buffer/ArrayBuffer memory where the runtime provides it, peak RSS,
runtime/heap settings and repetition counts. Snapshot and peak memory include
the SDK, expected and original fixtures, byte sink, response processing and
verification; they do not identify serializer-only peak heap, retained memory,
temporary allocation volume or GC cost. Median/p95 and paired differences use
the same shared driver as the collection workload. The collection command,
sampling policy and output fields are preserved. A p95 of per-child batch means
is not per-request tail latency.

Keep exact package/harness revisions, dependency inventories and worker settings
with at least five independent raw batches. This addition has received manual
source review only; the normal hosted SDK regression suite does not execute
these files. No baseline measurement, runtime verification of the workload or
speedup is claimed. Query encoding workloads, multipart setup, response parsing,
allocation/GC profiling and the remaining #219/#222 acceptance criteria remain
open.

## Separate GC observation pass

`gc-collections.js` reuses the collection fixtures, SDK paths and paired driver
for an instrumented observation pass contributing to
[#221](https://github.com/route4me/route4me-nodejs-sdk/issues/221). It covers 1,
100 and 10,000 records with the same seed and per-size call counts as
`collections.js`. It adds no SDK behavior, dependency or forced-GC requirement.

Only on a separately authorized, network-isolated Linux measurement worker,
with the staged packages and evidence requirements described above:

```sh
node build-config/benchmarks/gc-collections.js "$BASELINE_DIR" "$BASELINE_REVISION" "$CANDIDATE_DIR" "$CANDIDATE_REVISION" 20 220 > collection-gc.json
```

Collect uninstrumented timing data separately using the existing `collections.js`
command, the same staged packages, seed and worker settings. Compare the matching
1/100/10,000 cases. The new pass is marked `observationMode: "instrumented-gc"`
and `timingComparable: false`; it publishes no request CPU, latency or throughput
results. The existing internal timing calls still occur, but their results are
discarded in this mode. The ordinary collection and JSON commands retain their
CLI and output fields and do not install the GC observer.

The observation window starts after SDK construction and fixture preparation,
immediately before the first operation. It ends after repeated calls and their
compatibility checks. It includes the capture harness, timing calls, assertions
and memory-snapshot overhead, so it does not isolate SDK-only garbage collection.
Four snapshots (before, after first, after warm-up, after repeated calls) record
`process.memoryUsage()` and `v8.getHeapSpaceStatistics()`. These include heap,
external and Buffer/ArrayBuffer memory where available, as well as the loaded
SDK and still-live fixture/expected/output objects. Space names and fields vary
with V8 and must be interpreted with the recorded runtime version.

The built-in `PerformanceObserver` aggregates GC count, total reported duration
and maximum reported duration, including bounded buckets by GC kind. It keeps
no per-event history. After the window closes, two event-loop turns deliver
buffered notifications; pending observer records are also drained on runtimes
that provide `takeRecords()`. The observer is then disconnected. Only completed
entries wholly within the window are counted; boundary-crossing or later entries
are excluded. The recorded window duration supports interpreting count/frequency,
not request-latency comparisons. Native GC notification behavior is runtime
dependent, and reported durations do not establish stop-the-world pause times.

The shared paired summaries cover GC count, GC duration and process-lifetime
peak RSS. A zero observed count can be normal for a short workload; it does not
mean zero allocation. Lower GC counts alone do not demonstrate an improvement,
and heap snapshot differences are not allocation rates or retained-object counts.
No `global.gc()`, `--expose-gc`, heap dump or allocation profiler is used. This
does not establish post-collection retained memory or long-lived-process behavior.

The APIs used for the minimum declared runtime are documented in the
[Node 12.19 performance hooks](https://nodejs.org/download/release/v12.19.0/docs/api/perf_hooks.html)
and [V8 counters](https://nodejs.org/download/release/v12.19.0/docs/api/v8.html).
No runtime matrix or workload execution is claimed by this source addition.
As with the other workloads, it is npm-excluded and must not run locally or in
hosted regression CI; separate execution authorization and spending limits apply.

This is a prepared observation mode, not a measured baseline or optimization.
Manual source review and the ordinary SDK regressions do not verify its runtime
measurements. Long-lived churn, order fixtures, allocation-site/rate profiling,
post-GC retention, event-loop delay and the remaining #219/#221 acceptance
criteria remain open. Keep instrumented evidence separate from uninstrumented
timings and collect at least five independent batches before drawing conclusions.

## Debug disabled/enabled comparison

`debug-collections.js` adds one focused
[#224](https://github.com/route4me/route4me-nodejs-sdk/issues/224) case using the
existing route-resequencing workload, fixtures and paired driver. The actual SDK
`Routes.resequence` method constructs its debug message before calling the
`route4me` debug namespace. Both modes retain the real conditional/debug path;
neither replaces that SDK call with a dependency-only microbenchmark.

On a separately authorized, network-isolated Linux measurement worker, with the
staged packages and evidence requirements described above, run manually:

```sh
node build-config/benchmarks/debug-collections.js "$BASELINE_DIR" "$BASELINE_REVISION" "$CANDIDATE_DIR" "$CANDIDATE_REVISION" 20 220 > collection-debug.json
```

The two scenarios are `route-resequence-debug-off` and
`route-resequence-debug-on`, each at 1/100/10,000 records with the existing
per-size warm-up and repetition policy. Each scenario gets separate fresh
baseline/candidate children. The shared summaries compare staged versions
within each mode; the raw observations also let readers examine the two modes
for the same version. They do not automatically calculate a paired on-minus-off
effect or establish that any difference exceeds noise.

After SDK construction and fixture setup, the harness resolves `debug` from the
staged package and explicitly disables all namespaces or enables exactly
`route4me`. The SDK and the dependency's formatting backend remain intact.
Final writes to `process.stderr.write` are counted in memory and discarded;
the namespace configuration and writer are restored afterward, including on
workload failure. The sink retains counters only, with no log history or text
in the result. It checks the known resequencing message and the absence of the
synthetic account key. This narrow check does not establish SDK-wide redaction.

CPU/wall intervals still measure the SDK's address mapping and request capture.
Disabled mode includes message construction and the disabled-debug check. Enabled
mode additionally includes the real debug formatter and the sink's byte counting,
message/key checks and callback bookkeeping. It excludes terminal/file writes,
backpressure and any logging service. This is a bounded in-memory comparison,
not a measurement of production log I/O or the separate `ILogger` interface.
The current message formats the body object as a short string; larger record
counts increase mapping work, not the amount of payload text in that message.

Each mode checks the same exact prepared request and unchanged caller data.
Disabled mode must emit no writes; enabled mode must emit the expected one
resequencing message per operation. Output adds the debug dependency version,
mode, write count, total emitted bytes and largest write size. Byte totals cover
first, warm-up and repeated calls, including the dependency's prefixes/timestamps.
Timing summaries remain per-child batch means, not per-request tail percentiles.
Other collection/JSON/GC commands retain their command and output formats.

This opt-in workload is npm-excluded and must not run locally or in hosted
regression CI. Separate execution authorization is required; no worker or spend
is authorized by this command. Source review and ordinary SDK regression checks
do not establish workload runtime correctness, a measured baseline or a speedup.
Validation/context dispatch, valid/invalid requests, absent optional arguments,
error contracts, long-string formatting, allocation profiling and event-loop
delay remain open in #219/#224. No runtime optimization is proposed.
