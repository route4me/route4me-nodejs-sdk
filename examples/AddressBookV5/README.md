# Address Book V5 examples

For creation, updates, deletion, exports, lookup, clusters and job results, see [Address Book V5 operations](operations.md). The [legacy V4 examples](../AddressBook/README.md) cover the older resource.

Each file runs directly with Node.js and reads `ROUTE4ME_API_KEY` from your environment. Importing a file sends no request; its exported function accepts an environment object and returns a promise. No embedded key, contact ID or job ID is used.

| Example | Existing SDK method | API operation |
| --- | --- | --- |
| `get-address-job-status.js` | `getContactsJobStatus` | GET `/api/v5.0/address-book/job-tracker/status/{job_id}` |
| `get-addresses-by-payload.js` | `getAddressesByBodyPayload` | POST `/api/v5.0/address-book/addresses/index/all` |
| `get-paginated-addresses.js` | `getAddressesPaginated` | GET `/api/v5.0/address-book/addresses/index/pagination` |
| `get-paginated-addresses-by-payload.js` | `getAddressesPaginatedByBodyPayload` | POST `/api/v5.0/address-book/addresses/index/pagination` |

These methods are on `client.AddressBookV5`. The SDK's default V5 base URL adds `https://wh.route4me.com/modules` to each path. The operations and payloads are defined by the [public Address Book specification](https://github.com/route4me/route4me-json-schemas/blob/e050bf4101aa27336a69f1fcf2c259b69ece9d36/API5/address-book.json).

Set the API key in your environment, then run one command from the repository root:

```text
node examples/AddressBookV5/get-address-job-status.js
node examples/AddressBookV5/get-addresses-by-payload.js
node examples/AddressBookV5/get-paginated-addresses.js
node examples/AddressBookV5/get-paginated-addresses-by-payload.js
```

The job-status example additionally requires `ROUTE4ME_ADDRESS_JOB_ID`, the ID returned by an address operation that starts an asynchronous job. The SDK returns `{ status: "processing" }` for a running job and follows HTTP 303 to the result when finished. Failed and cancelled jobs reject the request. It does not create a job or poll repeatedly.

The three contact examples accept optional settings:

| Setting | Used by | Example default |
| --- | --- | --- |
| `ROUTE4ME_ADDRESS_QUERY` | All three contact examples | Empty search string |
| `ROUTE4ME_OFFSET` | All-addresses POST | `0` |
| `ROUTE4ME_LIMIT` | All-addresses POST | `10` |
| `ROUTE4ME_PAGE` | Both pagination examples | `1` |
| `ROUTE4ME_PER_PAGE` | Both pagination examples | `10` |

The POST examples put `fields`, nested `filter.query`, and pagination values in the JSON body. The GET example puts `query`, `page` and `per_page` in the query string. They make one SDK call and print the returned JSON. Their small default limits are example choices, not SDK or API limits. Invalid pagination settings fail before a request; request failures exit with a nonzero code and a message that does not print credentials.
