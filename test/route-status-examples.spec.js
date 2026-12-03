"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("./helper")
const getStatus = require("../examples/RouteStatus/get-status")
const getHistory = require("../examples/RouteStatus/get-status-history")
const rollback = require("../examples/RouteStatus/rollback-status")
const update = require("../examples/RouteStatus/update-status")
const planned = require("../examples/RouteStatus/set-planned-status")

const apiKey = "11111111111111111111111111111111"
const routeId = "0123456789ABCDEF0123456789ABCDEF"
const baseUrl = "https://wh.route4me.com/modules/api/v5.0/route-status"

describe(helper.toSuiteName(__filename), () => {
	let req
	const response = { data: { route_id: routeId, status: "started" } }
	const environment = Object.freeze({ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_ROUTE_ID: routeId })

	beforeEach(() => {
		req = null
		const methods = ["get", "post"]
		methods.forEach((method) => {
			saMock[method]("*", (r) => {
				req = r
				req.method = method.toUpperCase()
				return { body: response }
			})
		})
	})

	afterEach(() => saMock.clearRoutes())

	const cases = [
		{ name: "get status", main: getStatus, method: "GET", suffix: `/${routeId}` },
		{ name: "history", main: getHistory, method: "GET", suffix: `/${routeId}/history`,
			env: { ROUTE4ME_STATUS_HISTORY_JSON: '{"order_by":"asc","start":0,"end":100}' },
			query: { order_by: "asc", start: "0", end: "100" } },
		{ name: "rollback", main: rollback, method: "GET", suffix: `/${routeId}/rollback` },
		{ name: "update", main: update, method: "POST", suffix: `/${routeId}`,
			env: { ROUTE4ME_STATUS_JSON: '{"status":"started","lat":0,"lng":0,"event_timestamp":0}' },
			body: { status: "started", lat: 0, lng: 0, event_timestamp: 0 } },
		{ name: "planned", main: planned, method: "POST", suffix: "/planned",
			env: { ROUTE4ME_ROUTE_IDS_JSON: JSON.stringify([routeId]) }, body: { route_ids: [routeId] } },
	]

	cases.forEach((example) => {
		it(`runs the ${example.name} example using the documented existing SDK contract`, async () => {
			const env = Object.freeze(Object.assign({}, environment, example.env))
			const result = await example.main(env)
			expect(result).to.deep.equal(response)
			helper.expectRequest(req, example.method, baseUrl + example.suffix,
				example.query || {}, example.body || null)
			expect(env.ROUTE4ME_API_KEY).to.equal(apiKey)
		})
	})

	it("runs the history example without optional filters", async () => {
		await getHistory(environment)
		helper.expectRequest(req, "GET", `${baseUrl}/${routeId}/history`, {}, null)
	})

	const invalid = [
		{ name: "missing API key", main: getStatus, env: { ROUTE4ME_ROUTE_ID: routeId } },
		{ name: "missing route ID", main: rollback, env: { ROUTE4ME_API_KEY: apiKey } },
		{ name: "missing update payload", main: update, env: environment },
		{ name: "invalid history JSON", main: getHistory,
			env: Object.assign({}, environment, { ROUTE4ME_STATUS_HISTORY_JSON: "[]" }) },
		{ name: "missing planned IDs", main: planned, env: environment },
		{ name: "empty planned IDs", main: planned,
			env: Object.assign({}, environment, { ROUTE4ME_ROUTE_IDS_JSON: "[]" }) },
	]

	invalid.forEach((example) => {
		it(`rejects ${example.name} before any request`, async () => {
			let error
			try {
				await example.main(example.env)
			} catch (err) {
				error = err
			}
			expect(error).to.be.instanceOf(Error)
			expect(req).to.equal(null)
		})
	})
})
