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
