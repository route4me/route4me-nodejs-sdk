"use strict"

// Create a client with your own API key before calling these examples:
// const { Route4Me } = require("route4me-nodejs-sdk")
// const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
// These functions do not make API calls until explicitly invoked.

exports.uploadFile = function uploadFile(client, filePath) {
	// A file path preserves its filename. For a Buffer, pass { fileName: "stops.csv" }.
	return client.FileUploading.uploadFile(filePath)
}

exports.getFilePreview = function getFilePreview(client, uploadId) {
	// Use the upload identifier returned by uploadFile.
	return client.FileUploading.getFilePreview(uploadId)
}

exports.uploadFileGeocode = function uploadFileGeocode(client, uploadId, defaultMap) {
	// Custom columns replace the standard mapping. Start with the upload response's default_map.
	const options = { timeout: 180000 }
	if (defaultMap) {
		options.arrValidCSVColumns = Object.assign({}, defaultMap, { address: { valid_headers: ["My column"] } })
	}
	return client.FileUploading.uploadFileGeocode(uploadId, options)
}

exports.uploadAddresses = function uploadAddresses(client) {
	// This uploads rows to temporary storage; the result is an upload receipt,
	// not a completed list of geocoded addresses.
	return client.Geocoding.uploadAddresses([
		{ address: "1355 Market Street, San Francisco, CA", lat: 0, lng: 0 },
		{ address: "10 Market Street, San Francisco, CA", lat: 0, lng: 0 },
	])
}
