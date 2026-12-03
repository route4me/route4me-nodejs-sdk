"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../../dist").Route4Me

describe("telematics gateway", () => {
	const client = new Route4Me("dummy-api-key")
	const connectionPath = "/api.v4/telematics/connections.php"
	const apiToken = "dummy gateway token & symbol"
	const connectionToken = "dummy connection token"
	const data = Object.freeze({ vendor_id: "example-vendor", validate_remote_credentials: false })
	let req
	let response

	beforeEach(() => {
		req = null
		response = { status: true, connections: [] }
		for (const method of ["get", "post", "put", "del"]) {
			saMock[method]("*", r => {
				req = r
				req.method = "del" === method ? "DELETE" : method.toUpperCase()
				return { body: response }
			})
		}
	})

	afterEach(() => saMock.clearRoutes())

	const cases = [
		{ name: "registerMember", args: [123], method: "GET", path: "/api.v4/telematics/register.php",
			query: { member_id: "123" } },
		{ name: "listConnections", args: [apiToken], method: "GET", path: connectionPath,
			query: { api_token: apiToken } },
		{ name: "getConnection", args: [apiToken, connectionToken], method: "GET", path: connectionPath,
			query: { api_token: apiToken, connection_token: connectionToken } },
		{ name: "createConnection", args: [apiToken, data], method: "POST", path: connectionPath,
			query: { api_token: apiToken }, body: data },
		{ name: "updateConnection", args: [apiToken, connectionToken, data], method: "PUT", path: connectionPath,
			query: { api_token: apiToken, connection_token: connectionToken }, body: data },
		{ name: "removeConnection", args: [apiToken, connectionToken], method: "DELETE", path: connectionPath,
			query: { api_token: apiToken, connection_token: connectionToken } },
		{ name: "getVendorsInfo", args: [apiToken], method: "GET", path: "/api.v4/telematics/vendors.php",
			query: { api_token: apiToken } },
	]

	cases.forEach(tc => {
		it(`${tc.name} sends the documented request in callback mode`, done => {
			client.Telematics[tc.name](...tc.args, (err, result) => {
				expect(err).to.equal(null)
				expect(result).to.deep.equal(response)
				helper.expectRequest(req, tc.method, client.baseUrl() + tc.path, tc.query, tc.body || null)
				expect(data).to.deep.equal({ vendor_id: "example-vendor", validate_remote_credentials: false })
				done()
			})
		})
	})

	it("preserves an empty connection response in promise mode", () => {
		response = []
		const promiseClient = new Route4Me("dummy-api-key", { promise: true })
		return promiseClient.Telematics.listConnections(apiToken).then(result => {
			expect(result).to.deep.equal([])
		})
	})

	it("supports connection writes in promise mode", () => {
		const promiseClient = new Route4Me("dummy-api-key", { promise: true })
		return promiseClient.Telematics.updateConnection(apiToken, connectionToken, data).then(result => {
			expect(result).to.deep.equal(response)
			helper.expectRequest(req, "PUT", client.baseUrl() + connectionPath,
				{ api_token: apiToken, connection_token: connectionToken }, data)
		})
	})
})
