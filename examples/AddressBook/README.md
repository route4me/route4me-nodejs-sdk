# Legacy Address Book examples

The SDK marks `AddressBook` as deprecated in favor of [AddressBookV5](../AddressBookV5/operations.md). These examples demonstrate the existing V4 interface for applications that still use it. They send one request to `https://api.route4me.com/api.v4/address_book.php`.

Set `ROUTE4ME_API_KEY` in your environment, then run a file from the repository root:

```text
node examples/AddressBook/get-contacts.js
node examples/AddressBook/get-paginated-contacts.js
node examples/AddressBook/get-routed-contacts.js
node examples/AddressBook/search-contacts.js
```

| File | Existing SDK method | Behavior |
| --- | --- | --- |
| [get-contacts.js](get-contacts.js) | `list([])` | No selected IDs or caller-supplied filters; the SDK sends an empty `address_id` value |
| [get-paginated-contacts.js](get-paginated-contacts.js) | `list(ids, options)` | One page with optional display filtering, or explicit IDs |
| [get-routed-contacts.js](get-routed-contacts.js) | `list([], options)` | One page of routed contacts |
| [search-contacts.js](search-contacts.js) | `search(query, options)` | Query, selected fields, pagination and optional display filtering |
| [update-contact.js](update-contact.js) | `update(id, data)` | PUT a patch with the explicit `address_id` in the body |
| [delete-contacts.js](delete-contacts.js) | `remove(ids)` | DELETE a body containing `address_ids` |

Pagination defaults to `ROUTE4ME_OFFSET=0` and `ROUTE4ME_LIMIT=10`. `get-paginated-contacts.js` accepts optional `ROUTE4ME_ADDRESS_IDS`, a comma-separated list of positive integer IDs. The same script covers both pagination alone and pagination with IDs. The existing `list` method requires its first argument, so these examples pass an empty array when no IDs are selected; calling `list()` without that argument is not supported.

When IDs are supplied, the service ignores paging and display settings. A single ID returns the contact itself.

`ROUTE4ME_ADDRESS_DISPLAY` accepts `all` (default), `routed` or `unrouted` in the pagination and search examples. The existing SDK uses the boolean `routed` option: `true` becomes `display=routed`, `false` becomes `display=unrouted`, and omitting it leaves the service's all-records default. The dedicated routed example always requests routed contacts.

The search example reads `ROUTE4ME_ADDRESS_QUERY` (empty by default) and requests the fields `address_id,address_alias,address_1`.

To change a contact, supply `ROUTE4ME_ADDRESS_ID` and `ROUTE4ME_ADDRESS_DATA`, a nonempty JSON object of fields to change, such as `{"address_alias":"Receiving desk"}`. To remove contacts, supply `ROUTE4ME_ADDRESS_IDS` with the IDs you intend to delete. Then run the relevant command:

```text
node examples/AddressBook/update-contact.js
node examples/AddressBook/delete-contacts.js
```

These commands act on your account. They do not create contacts or select deletion targets automatically. Missing IDs or an empty update object fail before a request. Each file prints the SDK result, exports an async function for reuse and sends no request merely by being imported. Request failures produce a nonzero exit code and a short message without request details.

The methods and the `routed` mapping are defined in the [existing public Node resource](https://github.com/route4me/route4me-nodejs-sdk/blob/c36b7e77a67168ad5d75a146567631833bcef875/src/resources/address-book.js).

