# Address book groups

`client.AddressBookGroups` adds group operations alongside the existing
`AddressBook` and `AddressBookV5` contact methods.

| Method | Request | Parameters |
| --- | --- | --- |
| `create(data, callback)` | POST `/api.v4/address_book_group.php` | Group definition in JSON body |
| `get(id, callback)` | GET `/api.v4/address_book_group.php` | `group_id` query parameter |
| `list(callback)` | GET `/api.v4/address_book_group.php` | All groups, without pagination |
| `update(id, data, callback)` | PUT `/api.v4/address_book_group.php` | Group definition and explicit `group_id` in JSON body |
| `remove(id, callback)` | DELETE `/api.v4/address_book_group.php` | `group_id` in JSON body |
| `search(data, options, callback)` | POST `/api.v4/address_book.php` | `fields`, `offset`, `limit`, `filter` in JSON body; optional `options.app_version` in query |
| `getContacts(id, callback)` | POST `/api/address_book/get_search_group_addresses.php` | `group_id` and `fields: ["address_id"]` in JSON body |
| `listV5(callback)` | GET `/api/v5.0/address-book/groups` on `baseUrl5` | No query parameters or body |
| `filterContacts(data, options, callback)` | POST `/api/v5.0/address-book/groups/filter/all` on `baseUrl5` | Required `data.rules` tree in JSON body; optional `options.display` in query |

Responses retain the API's group object, group array, contact search result,
or removal status object. A failed removal reports an error. Creation requires `group_color`.
`search` requires a nonempty `filter` and returns values in API order, which may
differ from `fields`. `getContacts` returns only IDs and reports `total` as 0. Caller objects
are not modified. The explicit ID passed to `update` takes precedence over any
`group_id` property in its data object.

Use callbacks with the default client. To use promises, construct a client with
`{ promise: true }` and omit callbacks. For example:

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.AddressBookGroups.list()
  .then(groups => console.log(groups))
  .catch(err => console.error(err.message))
```

The executable example uses promises. Set `ROUTE4ME_API_KEY`, then explicitly
run one command from the repository root. Replace `GROUP_ID` with an existing
group ID. The create, update and remove commands modify account data.

```sh
node examples/AddressBookGroups/address-book-groups.js list '{}'
node examples/AddressBookGroups/address-book-groups.js get '{"group_id":"GROUP_ID"}'
node examples/AddressBookGroups/address-book-groups.js create '{"group_name":"Customers","group_color":"92e1c0","filter":{"condition":"AND","rules":[{"id":"address_1","field":"address_1","operator":"contains","value":"Louisville"}]}}'
node examples/AddressBookGroups/address-book-groups.js update '{"group_id":"GROUP_ID","group_color":"00ff00"}'
node examples/AddressBookGroups/address-book-groups.js remove '{"group_id":"GROUP_ID"}'
node examples/AddressBookGroups/address-book-groups.js search '{"fields":["address_id"],"offset":0,"limit":10,"filter":{"query":"Louisville","display":"all"}}'
node examples/AddressBookGroups/address-book-groups.js contacts '{"group_id":"GROUP_ID"}'
```

Importing the example does not send requests. A group filter may select custom
fields using a rule such as `field: "custom_data.customer_code"`.

The contracts follow the public [.NET group methods](https://github.com/route4me/route4me-net-core/blob/084c583ffa66cc7d9266db81384e578a73caaf8a/route4me-csharp-sdk/Route4MeSDKLibrary/Route4MeManager.cs#L4002),
[PHP group methods](https://github.com/route4me/route4me-php-sdk/blob/cae844c1b64852447acc6c50fe08b0c09ab909b6/src/Route4Me/AddressBookGroup.php),
and [cURL group examples](https://github.com/route4me/route4me-curl/tree/c96af7da7f3fbd11b71b84e172c10e32401d619c/Linux/Addressbook/AddressBookGroup).
Contact retrieval uses the PHP and cURL JSON body contract. The legacy .NET
implementation puts `group_id` in the query instead. Search results contain
contacts matching the filter; `list` retrieves the group definitions.

## V5 groups and matching contacts

The V5 methods use the default `baseUrl5` of
`https://wh.route4me.com/modules`. They send the API key in the
`Authorization: Bearer ...` header and omit `api_key` from the query.
`listV5` returns the full `{ results: [...] }` envelope, unlike the V4
`list` method's array. It sends no request body.

`filterContacts` returns **contacts matching rules**, not group definitions.
Its response retains `results`, `total`, `fields` and any additional properties
provided by the service. It does not unwrap or reorder rows. Supply `rules` as
an object containing `condition` and `rules`; nested rule groups are supported.
The SDK passes the supplied body through without rewriting the rule tree,
field projection, ordering, bounding box or pagination. It checks that `rules`
is an object; the service validates individual rule fields and operators.

The optional `display` query accepts `all`, `routed` or `unrouted`. Omitting
it leaves the server default (`all`) in effect. Other body options include
`fields` (an ordered array of field names), `order_by` (field/direction pairs),
`bounding_box` (all of `top`, `left`, `bottom`, `right`), `offset` and `limit`.
Zero offsets and caller object contents are preserved.

The separate [V5 example](address-book-groups-v5.js) exports two functions.
Importing it does not create a client or make a request. To explicitly run
the example with your own promise-enabled client:

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const examples = require("./examples/AddressBookGroups/address-book-groups-v5")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

async function run() {
  const groups = await examples.listGroups(client)
  const contacts = await examples.findMainStreetContacts(client)
  console.log({ groups: groups.results.length, matchingContacts: contacts.total })
}

run().catch(err => console.error(err.message))
```

Default clients can use `listV5(callback)` and
`filterContacts(data, callback)` or `filterContacts(data, options, callback)`.
These contracts follow the current public
[Java V5 manager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/addressbook/AddressBookManagerV5.java)
and [published V5 group specification](https://github.com/route4me/route4me-json-schemas/blob/af8c169776ecf14fd9d565ba0ea411dcdae358a3/API5/address-book-group.json).
