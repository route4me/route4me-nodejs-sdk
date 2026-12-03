"use strict"

// Importing this module makes no requests. Pass a configured Route4Me client
// and IDs from your account. Each function supports promises or callbacks.

function createCustomer(client, accountablePersonId, callback) {
	return client.Customers.create({
		name: "Example Customer",
		external_id: "example-customer-001",
		status: 1,
		accountable_person_id: accountablePersonId,
	}, callback)
}

function getCustomer(client, customerId, callback) {
	return client.Customers.get(customerId, callback)
}

function updateCustomer(client, customerId, callback) {
	return client.Customers.update(customerId, { name: "Updated Example Customer" }, callback)
}

function removeCustomer(client, customerId, callback) {
	return client.Customers.remove(customerId, callback)
}

module.exports = { createCustomer, getCustomer, updateCustomer, removeCustomer }
