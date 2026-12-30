"use strict"

// Pass a configured Route4Me client. Importing this example sends no request.
// With a promise client:
//   const config = await getApiConfig(client)
// With a callback client:
//   getApiConfig(client, (error, config) => { /* use config.api_capabilities */ })
function getApiConfig(client, callback) {
	return client.AuthHistory.getApiConfig(callback)
}

module.exports = getApiConfig
