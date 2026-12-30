"use strict"

const assert = require("assert").strict
const { createRequire } = require("module")
const sdk = require("route4me-nodejs-sdk")
const request = createRequire(require.resolve("route4me-nodejs-sdk"))("superagent")

async function checkPackage() {
	const client = new sdk.Route4Me("offline-test-key", { promise: true })
	const original = request.Request.prototype.end
	const failure = new Error("Synthetic transport failure")
	const route = { route_id: "0123456789ABCDEF0123456789ABCDEF" }
	let calls = 0
	request.Request.prototype.end = function finish(callback) {
		calls += 1
		assert.equal(this.method, "GET")
		assert.equal(this.qs.route_id, route.route_id)
		if (calls === 1) callback(null, { body: route, statusCode: 200 })
		else callback(failure)
		return this
	}
	try {
		assert.deepEqual(await client.Routes.get(route.route_id), route)
		await assert.rejects(client.Routes.get(route.route_id),
			err => err instanceof sdk.Route4MeApiError && err.innerError === failure)
		assert.equal(calls, 2)
		console.log(`Node ${process.version}: packed SDK imported, 2 transport cases passed, 0 skipped`)
	} finally {
		request.Request.prototype.end = original
	}
}

checkPackage().catch(err => {
	console.error(err)
	process.exitCode = 1
})
