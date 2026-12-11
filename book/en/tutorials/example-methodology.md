# Writing testable examples

Use the standalone pattern in `examples/AddressBookV5/` when adding or updating
an example. Keep each operation in its resource folder, with a README describing
the SDK method, required settings, defaults and response shape. Confirm that the
SDK operation exists before documenting it.

An example exports a short `main(environment = process.env)` function that
returns the SDK promise. It makes requests only when that function is called.
A `require.main === module` guard invokes a small shared command-line runner
when the file is run directly. Reuse a resource's existing `common.js` for client
construction and setting validation where appropriate. Keep resource-specific
inputs and the SDK call visible in the example.

Read credentials and existing object IDs from explicit settings. Do not embed
working credentials or account-specific IDs. Document whether an operation
changes or deletes data, require its necessary inputs, and avoid creating
unrelated objects as setup. Keep failures useful without printing credentials.

## Test the same source

Place Mocha assertions and transport fixtures in `test/`, not inside the example.
Import the example's exported function and invoke it with a fake environment and
mocked transport. Check that importing it makes no request, that invalid settings
fail before a request, and that valid settings produce the expected method,
path, query or body, and returned response. Verify command-line failure behavior
when it is relevant. The hosted offline suite provides the network guard.

For a concrete implementation, see
[`get-paginated-addresses.js`](../../../examples/AddressBookV5/get-paginated-addresses.js)
and its [separate tests](../../../test/resources/address-book-examples.spec.js).
The example contains no Mocha helpers, assertions or fixture data.

## Include source in repository documentation

The [address book pagination page](../examples/address-book-pagination.md) embeds
that example's complete source between `example-source` markers. The small
`build-config/sync-example-docs.js` utility reads the source as text; it does not
import or execute the example. It replaces only the marked block, normalizes
line endings, and preserves the surrounding explanation. Register each source
under its book page in the script. A page with multiple examples gives each
block its own name, such as `<!-- example-source:forward-geocoding:start -->`
and `<!-- example-source:forward-geocoding:end -->`. Keep each pair within its
own section so links to neighboring examples continue to work.

After editing the source, refresh the embedded block with:

```text
node build-config/sync-example-docs.js --write
```

CI runs the read-only synchronization check after the existing build and offline
tests:

```text
node build-config/sync-example-docs.js --check
```

It fails if the block has drifted or its marker pair is missing, duplicated or
reversed. The checked Markdown works in the repository and existing book
navigation without a documentation server or an external publishing step.

## Remaining coverage

The book includes tested examples for paginating address book contacts, creating
an order custom field and [working with a proof-of-delivery workflow](../examples/proof-of-delivery-workflow.md).
The [combined examples page](../examples/all.md)
also includes the native and Bluebird forward-geocoding examples from their
tested sources.
Issue #32 also tracks adoption across the historical example catalog and
publication to the external website.
