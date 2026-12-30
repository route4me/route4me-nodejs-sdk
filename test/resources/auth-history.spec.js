"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)

const helper = require("../helper")
const { Route4Me } = require("../../dist")
const getApiConfigExample = require("../../examples/AuthHistory/get-api-config")

const testApiKey = "11111111111111111111111111111111"
const path = "/api/v5.0/auth-history/apiconf"

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response

	beforeEach(() => {
		req = null
		status = 200
		response = {
			api_capabilities: {
				sortable_fields: ["created_at"],
				filterable_fields: ["member_id", "device_type"],
				search: true,
			},
			api_preferences: { force_server_side_search: true, partial_load: false, simple_pagination: true },
		}
		saMock.get("*", (r) => {
			req = r
			return { status, body: response }
		})
	})

	afterEach(() => {
		saMock.clearRoutes()
	})

	function expectConfigRequest(baseUrl) {
		expect(req.url).to.equal(baseUrl + path)
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.query).to.deep.equal({})
		expect(req.body || {}).to.deep.equal({})
	}

	it("retrieves capability metadata with bearer authentication in callback mode", (done) => {
		const client = new Route4Me(testApiKey)
		client.AuthHistory.getApiConfig((error, config) => {
			expect(error).to.be.null
			expect(config).to.deep.equal(response)
			expectConfigRequest(client.baseUrl5())
			done()
		})
	})

	it("returns the configuration through the inert example in promise mode", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return getApiConfigExample(client).then((config) => {
			expect(config).to.deep.equal(response)
			expect(config.api_preferences.partial_load).to.equal(false)
			expectConfigRequest(client.baseUrl5())
		})
	})

	it("passes the example callback through and respects a configured V5 base URL", (done) => {
		const client = new Route4Me(testApiKey, { baseUrl5: "https://example.invalid/modules" })
		getApiConfigExample(client, (error, config) => {
			expect(error).to.be.null
			expect(config).to.deep.equal(response)
			expectConfigRequest("https://example.invalid/modules")
			done()
		})
	})

	it("reports an HTTP failure to the callback", (done) => {
		status = 401
		response = { status: false, messages: ["Unauthenticated"] }
		const client = new Route4Me(testApiKey)
		client.AuthHistory.getApiConfig((error, config) => {
			expect(error).to.be.an.instanceof(Error)
			expect(error.name).to.equal("Route4MeApiError")
			expect(error.innerError.status).to.equal(401)
			expect(config).to.be.undefined
			expectConfigRequest(client.baseUrl5())
			done()
		})
	})

	it("rejects the promise on an HTTP failure", () => {
		status = 401
		response = { status: false, messages: ["Unauthenticated"] }
		const client = new Route4Me(testApiKey, { promise: true })
		return client.AuthHistory.getApiConfig().then(() => {
			throw new Error("Expected HTTP failure to reject")
		}, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(error.name).to.equal("Route4MeApiError")
			expectConfigRequest(client.baseUrl5())
		})
	})

	it("preserves the custom response validator", (done) => {
		const validationError = new Error("Invalid capability configuration")
		const client = new Route4Me(testApiKey, {
			validate(data, context) {
				expect(data).to.deep.equal(response)
				expect(context).to.be.null
				return validationError
			},
		})
		client.AuthHistory.getApiConfig((error, config) => {
			expect(error).to.equal(validationError)
			expect(config).to.be.undefined
			done()
		})
	})
})
