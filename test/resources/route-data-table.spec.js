"use strict"

const assert = require("assert")
const sdk = require("../../dist")
const mock = require("superagent-mocker")(require("superagent"))

describe("V5 route data table", () => {
	const key = "example-key"
	const baseUrl5 = "https://example.invalid/modules"
	let requests
	let response
	let status

	beforeEach(() => {
		requests = []
		status = 200
		response = { api_capabilities: { multi_sorting_enabled: false }, api_preferences: {}, extra: "keep" }
		for (const method of ["get", "post"]) {
			mock[method]("*", req => {
				requests.push({ method, req })
				return { status, body: response }
			})
		}
	})
	afterEach(() => mock.clearRoutes())

	function checkRequest(method, url) {
		assert.strictEqual(requests.length, 1)
		assert.strictEqual(requests[0].method, method)
		const req = requests[0].req
		assert.strictEqual(req.url, url)
		assert.deepStrictEqual(req.query, {})
		assert.strictEqual(req.headers.authorization, "Bearer " + key)
		return req
	}

	it("reads the primary configuration under the configured V5 base", done => {
		sdk(key, { baseUrl5 }).Routes.getDataTableConfig((err, result) => {
			if (err) return done(err)
			assert.deepStrictEqual(result, response)
			checkRequest("get", baseUrl5 + "/api/v5.0/routes/datatable/config")
			done()
		})
	})

	it("reads the distinct fallback configuration directly", async () => {
		const routes = sdk(key, { promise: true }).Routes
		assert.deepStrictEqual(await routes.getFallbackDataTableConfig(), response)
		checkRequest("get", "https://wh.route4me.com/modules/api/v5.0/routes/fallback/datatable/config")
	})

	it("preserves filter fields, sort order and returned route rows", async () => {
		const criteria = Object.freeze({
			filters: Object.freeze({ route_id: Object.freeze(["b", "a"]) }),
			order_by: Object.freeze([Object.freeze(["route_name", "asc"])]), per_page: 10,
		})
		response = [{ route_id: "b", extra: false }, { route_id: "a" }]
		const routes = sdk(key, { promise: true, baseUrl5 }).Routes
		assert.deepStrictEqual(await routes.getDataTable(criteria), response)
		assert.deepStrictEqual(checkRequest("post", baseUrl5 + "/api/v5.0/routes/datatable").body, criteria)
	})

	it("sends an empty JSON object when only a callback is supplied", done => {
		response = { data: [], meta: { total: 0 } }
		sdk(key, { baseUrl5 }).Routes.getDataTable((err, result) => {
			if (err) return done(err)
			assert.deepStrictEqual(result, response)
			assert.deepStrictEqual(checkRequest("post", baseUrl5 + "/api/v5.0/routes/datatable").body, {})
			done()
		})
	})

	it("rejects invalid request shapes before transport", async () => {
		const routes = sdk(key, { promise: true }).Routes
		for (const criteria of [[], "Morning", 1]) {
			await assert.rejects(routes.getDataTable(criteria), sdk.Route4MeValidationError)
		}
		assert.strictEqual(requests.length, 0)
	})

	it("returns the API error without sending a fallback request", async () => {
		status = 403
		response = { message: "Access denied" }
		const routes = sdk(key, { promise: true, baseUrl5 }).Routes
		await assert.rejects(routes.getDataTableConfig(), sdk.Route4MeApiError)
		checkRequest("get", baseUrl5 + "/api/v5.0/routes/datatable/config")
	})
})
