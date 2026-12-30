# Address Book V5 operations

These scripts call existing `Route4Me.AddressBookV5` methods once and print their returned JSON. Set `ROUTE4ME_API_KEY` in your environment, supply the inputs below, then run a file from the repository root, for example:

```text
node examples/AddressBookV5/get-addresses.js
node examples/AddressBookV5/get-depot-addresses.js
node examples/AddressBookV5/get-address-custom-fields.js
```

Each file also exports an async function accepting an environment object. Importing it sends no request. The shared runner prints a short failure message and sets a nonzero exit code without printing request details.

## Listing and lookup

| File | Existing SDK method | Settings |
| --- | --- | --- |
| [get-addresses.js](get-addresses.js) | `getAddresses` | Optional query, display, offset and limit |
| [get-addresses-by-ids.js](get-addresses-by-ids.js) | `getAddressesByIds` | Required `ROUTE4ME_ADDRESS_IDS` |
| [get-depot-addresses.js](get-depot-addresses.js) | `getAddressesDepots` | API key only |
| [get-address-clusters.js](get-address-clusters.js) | `getAddressClusters` | Optional query and display |
| [get-address-clusters-by-payload.js](get-address-clusters-by-payload.js) | `getAddressClustersByBodyPayload` | Optional query and cluster precision |
| [get-address-custom-fields.js](get-address-custom-fields.js) | `getAddressCustomFields` | API key only |
| [get-address-job-result.js](get-address-job-result.js) | `getContactsJobResult` | Required `ROUTE4ME_ADDRESS_JOB_ID` |

`ROUTE4ME_ADDRESS_QUERY` defaults to an empty search string. `ROUTE4ME_ADDRESS_DISPLAY` accepts `all` (default), `routed` or `unrouted`. The all-addresses GET uses `ROUTE4ME_OFFSET=0` and `ROUTE4ME_LIMIT=10` by default; it requests `address_id,address_alias,address_1`. It returns one limited result set, not an automatic traversal of every address.

GET clusters sends `query` and `display` in the query string. POST clusters sends `filter.query` and `clustering.precision` in the body. `ROUTE4ME_CLUSTER_PRECISION` is an integer from 1 to 12 and defaults to 5.

For pagination and all-addresses POST, use the [existing listing examples](README.md). The [legacy V4 examples](../AddressBook/README.md) cover the older `AddressBook` resource.

## Creating, updating and deleting

These commands change contacts in the account selected by the API key. Supply your own intended records, IDs and area selections. The scripts do not create sample contacts or discover deletion targets.

| File | Existing SDK method | Required settings |
| --- | --- | --- |
| [batch-create-addresses.js](batch-create-addresses.js) | `addMultipleAddresses` | `ROUTE4ME_ADDRESSES` |
| [update-address.js](update-address.js) | `updateAddressById` | `ROUTE4ME_ADDRESS_ID`, `ROUTE4ME_ADDRESS_DATA` |
| [batch-update-addresses.js](batch-update-addresses.js) | `updateAddressesByIds` | `ROUTE4ME_ADDRESS_IDS`, `ROUTE4ME_ADDRESS_DATA` |
| [update-addresses-by-areas.js](update-addresses-by-areas.js) | `updateAddressesByAreas` | `ROUTE4ME_ADDRESS_FILTER`, `ROUTE4ME_ADDRESS_DATA` |
| [delete-addresses-by-ids.js](delete-addresses-by-ids.js) | `deleteAddressesByIds` | `ROUTE4ME_ADDRESS_IDS` |
| [delete-addresses-by-areas.js](delete-addresses-by-areas.js) | `deleteAddressesByAreas` | `ROUTE4ME_ADDRESS_FILTER` |

For example, after setting the required values:

```text
node examples/AddressBookV5/update-address.js
node examples/AddressBookV5/batch-update-addresses.js
node examples/AddressBookV5/delete-addresses-by-ids.js
```

`ROUTE4ME_ADDRESS_ID` is one positive integer. `ROUTE4ME_ADDRESS_IDS` is a comma-separated list of positive integer IDs. They must be representable as JavaScript safe integers.

`ROUTE4ME_ADDRESS_DATA` is a nonempty JSON object of fields to change, for example `{"address_alias":"Receiving desk"}`. The batch-update example adds `address_ids` from the explicit ID setting. It updates those IDs together, rather than sending an array of separate patches.

`ROUTE4ME_ADDRESSES` is a nonempty JSON array of address objects. The SDK wraps it in `{"data":[...]}`. A shape illustration is:

```json
[{"address_1":"Your full street address","address_alias":"Receiving desk","cached_lat":38.024654,"cached_lng":-77.338814}]
```

Replace the illustrated address and coordinates with the records you intend to create. The API validates the address fields.

The area examples require `ROUTE4ME_ADDRESS_FILTER` to contain a nonempty `selected_areas` array. Each item has a `type` (`circle`, `polygon` or `rect`) and a nonempty `value` object. For example:

```json
{"selected_areas":[{"type":"circle","value":{"center":{"lat":38.024654,"lng":-77.338814},"distance":1000}}]}
```

Set your intended area before running an area command. Optional `query` and `bounding_box` fields can accompany the selection. These examples reject missing or empty selections; they do not validate every geometry field.

## Export jobs and job results

| File | Existing SDK method | Required setting |
| --- | --- | --- |
| [export-addresses-by-ids.js](export-addresses-by-ids.js) | `exportAddressesByIds` | `ROUTE4ME_ADDRESS_IDS` |
| [export-addresses-by-area-ids.js](export-addresses-by-area-ids.js) | `exportAddressesByAreaIds` | `ROUTE4ME_TERRITORY_IDS` |
| [export-addresses-by-areas.js](export-addresses-by-areas.js) | `exportAddressesByAreas` | `ROUTE4ME_ADDRESS_FILTER` |

`ROUTE4ME_TERRITORY_IDS` is a comma-separated list of existing territory IDs, kept as strings. The examples submit `ids`, `territory_ids` or `filter`, respectively. They leave optional export filename and format settings at the service defaults.

Export methods return the existing SDK `{data, status, location}` wrapper. V5 deletion methods return `{data, status, jobId, location}`; absent headers produce empty strings. A 202 response means the operation was accepted, not that the background work has finished. The scripts print the result and do not download a file or follow the location automatically. `updateAddressesByAreas` returns the response body without the wrapper.

Set `ROUTE4ME_ADDRESS_JOB_ID` to an existing address job ID and run:

```text
node examples/AddressBookV5/get-address-job-status.js
node examples/AddressBookV5/get-address-job-result.js
```

Each checks once. The job-result example prints the decoded JSON. Export jobs use separate endpoints at `/api/v5.0/address-book/addresses/export/status/{id}` and `/api/v5.0/address-book/addresses/export/result/{id}`. The ID is encoded as a single URL path segment.

## Request contracts

The default V5 base URL is `https://wh.route4me.com/modules`; the SDK appends `/api/v5.0/address-book/addresses` and these suffixes:

| Operation | Method and suffix |
| --- | --- |
| Batch create / batch update | POST `/batch-create` / PUT `/batch-update` |
| Update one address | PUT `/{address_id}` |
| List / paginated list | GET or POST `/index/all` / `/index/pagination` |
| Multiple IDs / depots | POST `/show` / GET `/depots` |
| Update / delete by area | PUT `/update-by-areas` / DELETE `/delete-by-areas` |
| Delete IDs | DELETE `/delete` |
| Exports | POST `/export`, `/export-by-area-ids`, `/export-by-areas` |
| Clusters / custom fields | GET or POST `/index/clustering` / GET `/custom-fields` |
| Contact job result (full path) | GET `/api/v5.0/address-book/job-tracker/result/{job_id}` |

See the [Address Book specification](https://github.com/route4me/route4me-json-schemas/blob/e050bf4101aa27336a69f1fcf2c259b69ece9d36/API5/address-book.json). The multiple-ID example preserves the SDK's `{"address_ids":[...]}` body, also used by the [current Python implementation](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/address_book_v5.py) and [.NET implementation](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/AddressBookContactsManagerV5.cs); the specification describes a different raw-array shape for that operation. The Python implementation also documents the depot and territory-ID export operations that are absent from that specification. These examples make no SDK interface or transport changes.

