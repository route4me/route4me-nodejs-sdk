# List root V5 order custom fields

`Orders.listCustomFieldsV5(callback?)` calls
`GET https://wh.route4me.com/modules/api/v5.0/orders/custom-fields` using bearer
authentication. The documented GET has no query selectors or request body, so
the method accepts only an optional callback. Promise mode follows the existing
client option `{ promise: true }`.

The full JSON response is preserved, including `status`, `code`, the `data` array and any extra
metadata. The [public response schema](https://github.com/route4me/route4me-json-schemas/blob/af8c169776ecf14fd9d565ba0ea411dcdae358a3/API5/order-custom-user-fields.json)
describes field records containing values such as `order_custom_field_id`, name,
label, type and type info. The method does not flatten or reinterpret those
records. A caller-provided validator receives a null context; the legacy V4
custom-field schema is not imposed on this response.

This endpoint is distinct from both `/api.v4/order_custom_user_fields.php` and
`/modules/api/v5.0/orders-platform/order-custom-user-fields`. Existing V4 methods
and the proposed OrdersV5 platform methods retain their separate behavior.

Set `ROUTE4ME_API_KEY` in your environment, then run from the repository root:

```text
node examples/Orders/list-custom-fields-v5.js
```

The example makes one request and prints the complete JSON result. Importing it
makes no request. Its exported function accepts an environment object and returns
a promise. Missing credentials fail before a request; command-line failures use
a message that does not print the credential.

The production host/path and GET are also present in the maintained
[cURL example](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/API_5/Windows/OrderCustomFields/get_custom_order_fields.bat).
That example shows query-key authentication; the specification permits both
query-key and bearer authentication. This method reuses the SDK's bearer support.
Offline regressions inspect actual request construction with a fake HTTPS
transport and synthetic JSON responses; they make no provider calls.
