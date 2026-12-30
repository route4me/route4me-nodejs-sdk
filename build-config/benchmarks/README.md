# Node.js startup measurements

This benchmark measures two operations separately: requiring the package through its declared Node.js entry point and constructing its first default client. The first factory call follows the measured import in the same child. Each observation uses a fresh Node.js process, a synthetic key and the repository's offline socket guard. It calls no SDK API method. The normal build and regression suite do not run the benchmark.

On an authorized, network-isolated Linux measurement worker, stage two package directories with their dependencies already installed. Run this script from the checkout containing the harness. Pass the exact source commit or verified registry integrity identifier for each directory. Keep the dependency lock or resolved dependency inventory, package integrity, harness revision, worker type and runtime settings alongside the output.

```sh
node build-config/benchmarks/startup.js "$BASELINE_DIR" "$BASELINE_REVISION" "$CANDIDATE_DIR" "$CANDIDATE_REVISION" 40 > startup.json
```

The runner alternates baseline-first and candidate-first pairs. Child processes receive an empty environment. The raw observations include elapsed and CPU time for each operation, CommonJS module-count growth, memory after construction and process-lifetime peak RSS. Elapsed-time summaries report the median and nearest-rank p95. Collect at least five independent batches and retain their raw observations to judge variability. With 20 to 40 samples per target, p95 is a coarse estimate.

The socket guard preloads Node's networking modules before timing starts. A sample fails if the SDK attempts a TCP or TLS connection, including attempts whose exceptions it catches. Network isolation at the worker level covers other network paths. On sample failure or timeout, the runner emits the failed pair and role, retains completed raw observations and exits unsuccessfully. Process launch time is excluded, and the operating system may cache files across samples. The memory snapshot includes Node and the harness and does not measure retained objects after garbage collection. For optimization decisions, compare a candidate against its exact unchanged parent with the same dependency versions. A published-release versus current-source comparison describes the users' upgrade path and can include intervening features.

[Baseline investigation](https://github.com/route4me/route4me-nodejs-sdk/issues/219) · [Startup investigation](https://github.com/route4me/route4me-nodejs-sdk/issues/225)
