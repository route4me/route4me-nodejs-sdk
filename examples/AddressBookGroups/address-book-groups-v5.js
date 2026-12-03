"use strict"

// Importing this module does not construct a client or send requests.
// Pass a client constructed with { promise: true } to run an example.
function listGroups(client) {
	return client.AddressBookGroups.listV5()
}

function findMainStreetContacts(client) {
	return client.AddressBookGroups.filterContacts({
		rules: {
			condition: "AND",
			rules: [{ id: "address_1", field: "address_1", operator: "contains", value: "Main St" }],
		},
		fields: ["address_id", "address_1"],
		limit: 50,
		offset: 0,
	}, { display: "routed" })
}

module.exports = { listGroups, findMainStreetContacts }
