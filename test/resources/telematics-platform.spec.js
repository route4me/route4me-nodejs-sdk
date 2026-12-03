"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const sinon = require("sinon")
const helper = require("../helper")
const { Route4Me, Route4MeApiError, Route4MeError } = require("../../dist")

const sdkKey = "sdk-key-must-not-reach-platform"
const apiToken = "platform-api-token"
const connectionToken = "platform-connection-token"
const baseUrl = "https://production-api-telematics.route4me.com/api"
const operations = [
	{ method: "listConnections", args: [apiToken], path: "/connections" },
	{ method: "getConnectionVehicles", args: [apiToken, connectionToken], path: `/connections/${connectionToken}/vehicles` },
	{ method: "getVehicleLocations", args: [apiToken, connectionToken], path: `/connections/${connectionToken}/vehicles/locations` },
	{ method: "resyncVehicles", args: [apiToken, connectionToken], path: `/connections/${connectionToken}/vehicles/resync` },
	{ method: "listErrors", args: [apiToken], path: "/errors" },
]

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	let client
	let redirects
	let logs
	let logger

	beforeEach(() => {
		req = null
		status = 200
		response = { data: [{ id: "vehicle-1" }], total: 1 }
		logs = []
		logger = {}
		;["debug", "info", "warn", "error"].forEach((level) => { logger[level] = (event) => logs.push(event) })
		client = new Route4Me(sdkKey, { promise: true, logger })
		redirects = sinon.spy(request.Request.prototype, "redirects")
		saMock.clearRoutes()
		saMock.get("*", (r) => { req = r; return { status, body: response } })
	})

	afterEach(() => {
		redirects.restore()
		saMock.clearRoutes()
	})

	function expectPlatformRequest(path, query) {
		expect(req.method).to.equal("GET")
		expect(req.url).to.equal(baseUrl + path)
		expect(req.query).to.deep.equal(Object.assign({}, query, { api_token: apiToken }))
		expect(req.query).not.to.have.property("api_key")
		expect(req.headers).not.to.have.property("authorization")
		expect(req.body).to.be.null
		expect(JSON.stringify({ url: req.url, headers: req.headers, query: req.query, body: req.body })).not.to.contain(sdkKey)
		expect(redirects.calledWith(0)).to.equal(true)
	}

	operations.forEach((operation) => {
		it(`${operation.method} uses its documented endpoint with only the platform token`, () =>
			client.TelematicsPlatform[operation.method](...operation.args).then((result) => {
				expect(result).to.deep.equal(response)
				expectPlatformRequest(operation.path)
			}))

		it(`${operation.method} supports callbacks`, (done) => {
			const callbackClient = new Route4Me(sdkKey, { logger })
			callbackClient.TelematicsPlatform[operation.method](...operation.args, (err, result) => {
				expect(err).to.be.null
				expect(result).to.deep.equal(response)
				expectPlatformRequest(operation.path)
				done()
			})
		})

		it(`${operation.method} propagates HTTP failures without tokens in the error or logs`, () => {
			status = 403
			response = { message: "Forbidden" }
			return client.TelematicsPlatform[operation.method](...operation.args).then(() => {
				throw new Error("Expected failed request to reject")
			}, (err) => {
				expect(err).to.be.instanceOf(Route4MeApiError)
				expect(err.innerError.status).to.equal(403)
				const diagnostic = err.message + JSON.stringify(err) + JSON.stringify(logs)
				;[apiToken, connectionToken, sdkKey].forEach((token) => expect(diagnostic).not.to.contain(token))
				expectPlatformRequest(operation.path)
			})
		})
	})

	it("sends error pagination without mutating caller options or forwarding other credentials", () => {
		const pagination = Object.freeze({ page: 0, limit: 20, api_key: sdkKey, api_token: "unrelated-token" })
		return client.TelematicsPlatform.listErrors(apiToken, pagination).then(() => {
			expectPlatformRequest("/errors", { page: "0", limit: "20" })
			expect(pagination.api_token).to.equal("unrelated-token")
		})
	})

	it("supports explicit pagination with a callback", (done) => {
		const callbackClient = new Route4Me(sdkKey)
		callbackClient.TelematicsPlatform.listErrors(apiToken, { page: 1, limit: 20 }, (err) => {
			expect(err).to.be.null
			expectPlatformRequest("/errors", { page: "1", limit: "20" })
			done()
		})
	})

	it("encodes connection tokens as one path segment", () =>
		client.TelematicsPlatform.getConnectionVehicles(apiToken, "connection/one?#").then(() => {
			expectPlatformRequest("/connections/connection%2Fone%3F%23/vehicles")
		}))

	it("requires a separate platform token instead of falling back to the SDK key", () => {
		;[undefined, null, "", " ", sdkKey].forEach((token) => {
			operations.forEach((operation) => {
				const args = [token].concat(operation.args.slice(1))
				expect(() => client.TelematicsPlatform[operation.method](...args)).to.throw(Route4MeError)
			})
		})
		expect(req).to.be.null
	})

	it("requires an explicit connection token for vehicle operations", () => {
		;["getConnectionVehicles", "getVehicleLocations", "resyncVehicles"].forEach((method) => {
			;[undefined, null, "", " ", ".", "..", sdkKey].forEach((token) => {
				expect(() => client.TelematicsPlatform[method](apiToken, token)).to.throw(Route4MeError)
			})
		})
		expect(req).to.be.null
	})

	it("keeps SDK host settings and API key authentication separate from the platform", () => {
		client = new Route4Me(sdkKey, { promise: true, baseUrl5: "https://sdk.example.invalid/modules" })
		return client.TelematicsPlatform.listConnections(apiToken).then(() => {
			expectPlatformRequest("/connections")
			return client.TeamManagement.get(123)
		}).then(() => {
			expect(req.url).to.equal("https://sdk.example.invalid/modules/api/v5.0/team/users/123")
			expect(req.query).to.deep.equal({ api_key: sdkKey })
			expect(req.headers).not.to.have.property("authorization")
		})
	})

	it("keeps successful request logs free of platform and connection tokens", () =>
		client.TelematicsPlatform.getConnectionVehicles(apiToken, connectionToken).then(() => {
			const diagnostic = JSON.stringify(logs)
			;[apiToken, connectionToken, sdkKey].forEach((token) => expect(diagnostic).not.to.contain(token))
		}))

	it("imports examples without requests and performs only the operation explicitly invoked", () => {
		const examples = require("../../code-examples/telematics-platform")
		expect(req).to.be.null
		return operations.reduce((promise, operation) => promise.then(() =>
			examples[operation.method](client, ...operation.args).then(() => {
				expectPlatformRequest(operation.path, operation.method === "listErrors" ? { page: "1", limit: "20" } : undefined)
			})), Promise.resolve())
	})
})
