# List a page of address book contacts

This example calls the existing `AddressBookV5.getAddressesPaginated` method once
and returns the SDK response. The complete source below comes from
[`get-paginated-addresses.js`](../../../examples/AddressBookV5/get-paginated-addresses.js).
It uses the adjacent [`common.js`](../../../examples/AddressBookV5/common.js) for
client construction, setting validation and command-line output.

Set `ROUTE4ME_API_KEY` in your environment before running the example. Optional
settings are `ROUTE4ME_ADDRESS_QUERY` (empty by default), `ROUTE4ME_PAGE` (1), and
`ROUTE4ME_PER_PAGE` (10). The page values must be integers of at least 1. These
small defaults are example choices, not API limits. A direct run makes a real
request using your account; documentation generation and offline tests do not.

Run from the repository root:

```text
node examples/AddressBookV5/get-paginated-addresses.js
```

<!-- example-source:start -->

```javascript
"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const options = {
		query: common.query(environment),
		page: common.integer(environment, "ROUTE4ME_PAGE", 1, 1),
		per_page: common.integer(environment, "ROUTE4ME_PER_PAGE", 10, 1),
	}
	return common.client(environment).AddressBookV5.getAddressesPaginated(options)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
```

<!-- example-source:end -->

Importing this file sends no request. Calling the exported function returns a
promise and accepts an explicit environment object, which lets the
[offline Mocha tests](../../../test/resources/address-book-examples.spec.js)
exercise the same source with fake credentials and mocked transports. The
command-line runner prints JSON on success and a credential-free message on
failure. The [resource README](../../../examples/AddressBookV5/README.md) explains
the endpoint, related examples and response behavior.

The source block is maintained by `build-config/sync-example-docs.js`; edit the
example source and synchronize the block rather than editing the copy here.
See the [example methodology](../tutorials/example-methodology.md).
