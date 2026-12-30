"use strict"

// Create a client with your own API key before invoking these examples:
// const { Route4Me } = require("route4me-nodejs-sdk")
// const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
// Importing this file does not make API calls.

exports.getDestination = function getDestination(client, destinationId) {
	return client.RouteDestinations.get(destinationId)
}

exports.getDestinationFields = function getDestinationFields(client) {
	return client.RouteDestinations.getFields()
}

exports.listRouteDestinations = function listRouteDestinations(client, routeId) {
	// Keep the returned items and pagination fields together.
	return client.RouteDestinations.list({
		filters: { route_id: routeId },
		page: 1,
		per_page: 20,
		order_by: [["sequence_no", "asc"]],
		fields: ["route_destination_id", "destination_name"],
	})
}

exports.getDestinationSequence = function getDestinationSequence(client, coordinates) {
	// Pass 3 to 24 [{lat, lng}, ...] locations. This computes an order only.
	return client.RouteDestinations.getSequence({ coordinates })
}

exports.getDestinationsByOrder = function getDestinationsByOrder(client, orderUuid) {
	return client.RouteDestinations.getByOrder(orderUuid)
}

// To remove a stop use client.Routes.unlinkAddress(routeId, addressId).

exports.findByLabel = function findByLabel(client, labelCode) {
	return client.RouteDestinations.getByLabelCode(labelCode)
}

exports.getColumns = function getColumns(client, configuratorKey) {
	return client.RouteDestinations.getColumns(configuratorKey)
}

exports.updateColumns = function updateColumns(client, configuratorKey, orderedColumnIds) {
	// Pass column IDs returned by getColumns, in the desired order.
	return client.RouteDestinations.updateColumns(configuratorKey, orderedColumnIds)
}

exports.getRouteCustomData = function getRouteCustomData(client, routeIds) {
	return client.Routes.getBulkCustomData(routeIds)
}

exports.getRouteCustomDataKeys = function getRouteCustomDataKeys(client) {
	return client.Routes.getCustomDataKeys()
}
