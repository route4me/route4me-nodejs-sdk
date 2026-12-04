# Create an order custom field

This command adds a field definition to your account through
`Orders.createOrderCustomFields`. Set `ROUTE4ME_API_KEY`, choose the field name
and label, and run the command from the repository root. For example, this
definition adds a checkbox for orders that require a signature.

```sh
node examples/Orders/add-order-custom-fields.js '{"order_custom_field_name":"signature_required","order_custom_field_label":"Signature required","order_custom_field_type":"checkbox","order_custom_field_type_info":{"short_label":"Sign"}}'
```

The command prints the SDK response. The [example file](../../../examples/Orders/add-order-custom-fields.js)
uses the same operation as the hosted offline tests.

<!-- example-source:start -->

```javascript
"use strict"

const { run, requireJsonObject } = require("./order-example")

// Creates an account-level custom-field definition.
async function addOrderCustomFields(client, [definitionJson, ...extra]) {
	if (extra.length) throw new RangeError("Supply one custom-field definition as JSON.")
	const definition = requireJsonObject(definitionJson)
	return client.Orders.createOrderCustomFields(definition)
}

if (require.main === module) run(addOrderCustomFields)
module.exports = addOrderCustomFields
```

<!-- example-source:end -->
