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
