# Order examples

Set `ROUTE4ME_API_KEY` and run these commands from the repository root. Use
order IDs from your account. Pass each JSON argument as one quoted string.

| Operation | Command |
| --- | --- |
| Get one order | `node examples/Orders/get-order.js ORDER_ID` |
| List the first 30 orders or selected IDs | `node examples/Orders/list-order.js [ORDER_ID ...]` |
| Read order history | `node examples/Orders/get-history.js ORDER_ID [TRACKING_NUMBER]` |
| Read one page of archived orders | `node examples/Orders/get-archive-of-orders.js [OPTIONS_JSON]` |
| Create an order | `node examples/Orders/add-order.js ORDER_JSON` |
| Create an account-level order custom field | `node examples/Orders/add-order-custom-fields.js CUSTOM_FIELD_DEFINITION_JSON` |
| Update an order | `node examples/Orders/update-order.js ORDER_ID ORDER_JSON` |
| Delete orders | `node examples/Orders/remove-order.js ORDER_ID [ANOTHER_ORDER_ID ...]` |

Listing with no IDs requests the first 30 orders. The archive command starts with an
empty cursor, ten orders per page and no filters. To request a subsequent page,
supply the options object, including the cursor returned by the service. The
command prints the response to that single request.

The last four commands change your account. Updating uses the ID given on the
command line. Deletion applies to every supplied ID and returns `true` on success.
For a custom-field definition and invocation, see the [order custom field
example](../../book/en/examples/create-order-custom-field.md).
