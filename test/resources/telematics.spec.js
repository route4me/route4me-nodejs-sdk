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
	const writePath = "/api/v5.0/telematics/connections"
	const data = Object.freeze({ vendor_id: "example-vendor", name: "Dispatch", vehicle_position_refresh_rate: 60,
		vendor_api_key: "dummy-vendor-key", validate_remote_credentials: false })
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

	function expectWrite(method, query) {
		expect(req.method).to.equal(method)
		expect(req.url).to.equal(client.baseUrl5() + writePath)
		expect(req.headers.authorization).to.equal("Bearer dummy-api-key")
		expect(req.query).to.deep.equal(query)
		expect(req.body).to.deep.equal(data)
	}

	it("rejects missing connection tokens without contacting the gateway", () => {
		const gateway = new Route4Me("dummy-api-key", { promise: true }).Telematics
		return Promise.all([gateway.getConnection(apiToken, ""), gateway.updateConnection(" ", data),
			gateway.removeConnection(apiToken, undefined)].map(call => call.then(() => {
			throw new Error("Expected a missing token error")
		}, err => {
			expect(err.message).to.contain("Connection token")
			expect(req).to.be.null
		})))
	})

	const cases = [
		{ name: "registerMember", args: [123], method: "GET", path: "/api.v4/telematics/register.php",
			query: { member_id: "123" } },
		{ name: "listConnections", args: [apiToken], method: "GET", path: connectionPath,
			query: { api_token: apiToken } },
		{ name: "getConnection", args: [apiToken, connectionToken], method: "GET", path: connectionPath,
			query: { api_token: apiToken, connection_token: connectionToken } },
		{ name: "createConnection", args: [data], method: "POST", path: writePath, query: {}, body: data },
		{ name: "updateConnection", args: [connectionToken, data], method: "PUT", path: writePath,
			query: { connection_token: connectionToken }, body: data },
		{ name: "removeConnection", args: [apiToken, connectionToken], method: "DELETE", path: connectionPath,
			query: { api_token: apiToken, connection_token: connectionToken } },
	]

	cases.forEach(tc => {
		it(`${tc.name} sends the documented request in callback mode`, done => {
			client.Telematics[tc.name](...tc.args, (err, result) => {
				expect(err).to.equal(null)
				expect(result).to.deep.equal(response)
				if (tc.body) {
					expectWrite(tc.method, tc.query)
				} else {
					helper.expectRequest(req, tc.method, client.baseUrl() + tc.path, tc.query, null)
				}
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
		return promiseClient.Telematics.updateConnection(connectionToken, data).then(result => {
			expect(result).to.deep.equal(response)
			expectWrite("PUT", { connection_token: connectionToken })
		})
	})

	;[false, true].forEach(promise => {
		it(`synchronizes pending vehicle data in ${promise ? "promise" : "callback"} mode`, done => {
			const payload = Object.freeze({
				vehicle_id: "vehicle-123",
				r4m_telematics_gateway_connection_id: 12,
				r4m_telematics_gateway_vehicle_id: 34,
			})
			response = { vehicle_id: payload.vehicle_id, vehicle_alias: "Delivery van" }
			let validationContext
			const syncClient = new Route4Me("dummy-api-key", {
				promise,
				validate: (body, context) => { validationContext = context; return body },
			})
			const check = result => {
				expect(result).to.deep.equal(response)
				expect(validationContext).to.equal("Vehicles.ResponseVehicle200")
				helper.expectRequest(req, "POST", syncClient.baseUrl5() + "/api/v5.0/vehicles/sync/pending", null, payload)
			}
			if (promise) {
				syncClient.VehiclesV5.syncPending(payload).then(result => { check(result); done() }).catch(done)
			} else {
				syncClient.VehiclesV5.syncPending(payload, (err, result) => {
					expect(err).to.equal(null)
					check(result)
					done()
				})
			}
		})
	})
})
