"use strict"

// Importing this module makes no requests. Pass a configured Route4Me client
// and IDs from your account. Each function supports promises or callbacks.

function listCustomers(client, callback) {
	return client.Customers.list({
		filters: { status: [1] },
		order_by: [["name", "asc"]],
		page: 1,
		per_page: 10,
		fields: ["customer_id", "name"],
	}, callback)
}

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
	// PUT clears every facility link if facility_ids is omitted.
	function changes(result) {
		const customer = result && (result.data || result)
		if (!customer || !Array.isArray(customer.facility_ids)) {
			throw new Error("Cannot preserve facility links without facility_ids")
		}
		return { name: "Updated Example Customer", facility_ids: customer.facility_ids.slice() }
	}

	if (typeof callback === "function") {
		return client.Customers.get(customerId, (error, result) => {
			if (error) return callback(error)
			let body
			try {
				body = changes(result)
			} catch (err) {
				return callback(err)
			}
			return client.Customers.update(customerId, body, callback)
		})
	}
	return client.Customers.get(customerId).then(result => client.Customers.update(customerId, changes(result)))
}

function removeCustomer(client, customerId, callback) {
	return client.Customers.remove(customerId, callback)
}

module.exports = { listCustomers, createCustomer, getCustomer, updateCustomer, removeCustomer }
