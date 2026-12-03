"use strict"

// Create a client with your own API key before invoking these examples:
// const { Route4Me } = require("route4me-nodejs-sdk")
// const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
// Importing this file does not make API calls.

exports.getDestination = function getDestination(client, destinationId) {
	return client.RouteDestinations.get(destinationId)
}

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

exports.getSingleRouteCustomData = function getSingleRouteCustomData(client, routeId) {
	return client.Routes.getCustomData(routeId)
}

exports.replaceRouteCustomData = function replaceRouteCustomData(client, routeId, fields) {
	// Supply every field to retain on this route.
	return client.Routes.updateCustomData(routeId, fields)
}
