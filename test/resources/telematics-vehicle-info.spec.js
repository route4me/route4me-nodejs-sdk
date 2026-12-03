"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me, Route4MeApiError, Route4MeError } = require("../../dist")

const sdkKey = "sdk-key-must-not-reach-platform"
const apiToken = "platform-api-token"
const vehicleId = "vehicle-123"
const baseUrl = "https://production-api-telematics.route4me.com/api"
const operations = [
	{ method: "listVehicles", args: [apiToken], path: "/info/vehicles" },
	{ method: "getVehicle", args: [apiToken, vehicleId], path: `/info/vehicle/${vehicleId}` },
	{ method: "getVehicleTracking", args: [apiToken, vehicleId], path: `/info/vehicle/${vehicleId}/track` },
]

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	let client

	beforeEach(() => {
		req = null
		status = 200
		response = { data: [{ vehicle_id: vehicleId, latitude: 0, longitude: 0 }], total: 1 }
		client = new Route4Me(sdkKey, { promise: true })
		saMock.clearRoutes()
		saMock.get("*", (r) => { req = r; return { status, body: response } })
	})

	afterEach(() => saMock.clearRoutes())

	function expectInfoRequest(path) {
		expect(req.method).to.equal("GET")
		expect(req.url).to.equal(baseUrl + path)
		expect(req.query).to.deep.equal({ api_token: apiToken })
		expect(req.headers).not.to.have.property("authorization")
		expect(req.body).to.be.null
		expect(JSON.stringify({ url: req.url, headers: req.headers, query: req.query })).not.to.contain(sdkKey)
	}

	operations.forEach((operation) => {
		it(`${operation.method} returns the full platform response through promises`, () =>
			client.TelematicsPlatform[operation.method](...operation.args).then((result) => {
				expect(result).to.deep.equal(response)
				expectInfoRequest(operation.path)
			}))

		it(`${operation.method} supports callbacks`, (done) => {
			const callbackClient = new Route4Me(sdkKey)
			callbackClient.TelematicsPlatform[operation.method](...operation.args, (err, result) => {
				expect(err).to.be.null
				expect(result).to.deep.equal(response)
				expectInfoRequest(operation.path)
				done()
			})
		})

		it(`${operation.method} propagates a platform HTTP failure`, () => {
			status = 404
			response = { message: "Not found" }
			return client.TelematicsPlatform[operation.method](...operation.args).then(() => {
				throw new Error("Expected failed request to reject")
			}, (err) => {
				expect(err).to.be.instanceOf(Route4MeApiError)
				expect(err.innerError.status).to.equal(404)
				expect(JSON.stringify(err)).not.to.contain(apiToken)
			})
		})
	})

	it("encodes vehicle IDs without changing the tracking path", () =>
		client.TelematicsPlatform.getVehicleTracking(apiToken, "vehicle/one?#").then(() => {
			expectInfoRequest("/info/vehicle/vehicle%2Fone%3F%23/track")
		}))

	it("requires a vehicle ID for information and tracking requests", () => {
		;[undefined, null, "", " ", ".", "..", sdkKey].forEach((id) => {
			expect(() => client.TelematicsPlatform.getVehicle(apiToken, id)).to.throw(Route4MeError)
			expect(() => client.TelematicsPlatform.getVehicleTracking(apiToken, id)).to.throw(Route4MeError)
		})
		expect(req).to.be.null
	})

	it("requires the separate telematics API token on every information operation", () => {
		operations.forEach((operation) => {
			;[undefined, null, "", sdkKey].forEach((token) => {
				const args = [token].concat(operation.args.slice(1))
				expect(() => client.TelematicsPlatform[operation.method](...args)).to.throw(Route4MeError)
			})
		})
		expect(req).to.be.null
	})

	it("imports examples without requests and forwards only the explicitly requested operation", () => {
		const examples = require("../../code-examples/telematics-vehicle-info")
		expect(req).to.be.null
		return operations.reduce((promise, operation) => promise.then(() =>
			examples[operation.method](client, ...operation.args).then(() => {
				expectInfoRequest(operation.path)
			})), Promise.resolve())
	})
})
