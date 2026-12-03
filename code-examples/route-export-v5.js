"use strict"

// Importing this example makes no requests. The result is a Buffer in Node.js
// and an ArrayBuffer in browsers. Save the bytes directly, or decode them only
// when you know the export's text encoding. No binary-to-text conversion occurs.
module.exports = function exportRoute(client, routeId, callback) {
	return client.Routes.exportV5(routeId, {
		format: "csv",
		all_custom_fields: false,
		columns: ["route_name", "address"],
	}, callback)
}
