# List V5 routes by offset and limit

`Routes.listByOffsetV5(options?, callback?)` requests one batch with
`POST https://wh.route4me.com/modules/api/v5.0/routes?limit=10&offset=0` and a
literal empty JSON body, `{}`. The API key is sent in the bearer header. The
method accepts only numeric `limit` and `offset`: limit must be a positive safe
integer and offset a nonnegative safe integer. The defaults of 10 and 0 bound
the example request; they are SDK choices, not claims about API limits.

The method returns the server JSON unchanged. It does not extract `data`, impose
a particular response schema, convert an array into a page, or request another
batch. Callback and promise modes follow the SDK's existing conventions. A
caller-supplied validator receives a null validation context because the existing
legacy route validation context does not describe both response forms.

## Run the example

Set `ROUTE4ME_API_KEY` in your environment. Optionally set `ROUTE4ME_LIMIT` and
`ROUTE4ME_OFFSET`, then run from the repository root:

```text
node examples/Routes/list-routes-by-offset-v5.js
```

The script makes one request and prints its JSON result. Importing it makes no
request; the exported function accepts an explicit environment and returns a
promise. Missing credentials or invalid numbers fail before a request.

## Contract and scope

The maintained [cURL request](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/API_5/Linux/Routes/list_routes.sh)
places `limit` and `offset` in the query and sends the adjacent
[empty JSON file](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/API_5/Linux/Routes/list_routes_data.json).
The [.NET builder](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/Route4MeManagerBase.cs)
also serializes its query-member fields into the URL and uses bearer
authentication for V5. Its `GetRoutes` return declaration is an array; the
[Java fixture](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/test/java/com/route4me/sdk/services/routing/RoutingManagerV5Test.java)
uses a pagination envelope. This method preserves either JSON shape without
guessing which the account returns.

`Routes.listV5` remains the separate JSON-filter operation at `/routes/list`.
This offset variant does not accept `page`, `per_page`, filters or arbitrary
JSON, including route creation, update or duplication fields. The Add-On Routes
specification uses `/modules/webapi/v5.0/`, a different path; this method uses
`/modules/api/v5.0/routes` only. Custom `baseUrl5` values retain the SDK's usual
path-prefix behavior.

Offline tests inspect real SuperAgent request construction through a fake HTTPS
transport. Their array and envelope responses are synthetic fixtures; no live
provider response or service availability is claimed.
