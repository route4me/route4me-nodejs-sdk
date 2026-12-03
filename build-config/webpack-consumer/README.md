# Webpack package consumer check

Hosted CI packs the current SDK with `npm pack --offline --ignore-scripts`, then
extracts that artifact into a separate consumer project's
`node_modules/route4me-nodejs-sdk`. The consumer imports the actual package name.
Its transitive dependencies come from the existing CI dependency installation;
there is no second dependency installation or additional testing service.

The existing webpack 4 dependency compiles the consumer with both `web` and
`node` targets. Normal webpack resolution selects the package's `browser` and
`main` entries respectively. The check asserts that compilation includes the
packed entry, never the checkout's source. There are no SDK aliases, custom
`mainFields`, or externalized npm dependencies in the consumer configuration.

Both resulting bundles are loaded and checked for version, exports, client
construction, and a mocked GET through the real bundled request manager and
SuperAgent, using both promises and callbacks. Import and construction must not
send requests. The web package exports the `Route4Me` class directly; the Node
package exports the callable factory plus its existing named exports. These
different public exports are preserved.

The web bundle runs in a Node VM with a fake XMLHttpRequest; the Node bundle
uses a fake HTTPS request and response stream. All requests use a fake key and
`example.invalid`. Socket/TLS connections are denied and counted, including
attempts whose errors are swallowed. No Route4Me service is contacted.

The CI step runs after the existing build and offline regression suite. It
reports each verified target and fails on packaging, compilation, entry
selection, runtime assertions, or network attempts. This verifies webpack 4
package consumption; it does not claim real-browser engine coverage, a browser
version matrix, webpack 5 compatibility, or support for older JavaScript syntax.
Browser service integration remains separate work under issue #49.
