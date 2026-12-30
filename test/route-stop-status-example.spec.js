"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("./helper")
const main = require("../examples/RouteStopStatus/update-status")

const apiKey = "11111111111111111111111111111111"
const endpoint = "https://wh.route4me.com/modules/api/v5.0/route-stop-status"
const environment = Object.freeze({
	ROUTE4ME_API_KEY: apiKey,
	ROUTE4ME_DESTINATION_IDS_JSON: "[12345]",
	ROUTE4ME_STOP_STATUS: "Completed",
})

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	let status
	beforeEach(() => {
		req = null
		response = { data: [{ destination_id: 12345, status: "Completed" }] }
		status = 200
		saMock.post("*", (r) => {
			req = r
			req.method = "POST"
			return { status, body: response }
		})
	})
	afterEach(() => saMock.clearRoutes())

	const cases = [
		{ status: "Skipped", ids: [12345] },
		{ status: "Completed", ids: [12345] },
		{ status: "Failed", ids: [12345] },
		{ status: "Empty", ids: [12345, 67890] },
	]
	cases.forEach((example) => {
		it(`runs the example for ${example.status} stop status`, async () => {
			const env = Object.freeze(Object.assign({}, environment, {
				ROUTE4ME_DESTINATION_IDS_JSON: JSON.stringify(example.ids),
				ROUTE4ME_STOP_STATUS: example.status,
			}))
			const result = await main(env)
			expect(result).to.deep.equal(response)
			helper.expectRequest(req, "POST", endpoint, {}, { destination_ids: example.ids, status: example.status })
			expect(env.ROUTE4ME_API_KEY).to.equal(apiKey)
		})
	})

	const invalid = [
		{ name: "missing API key", values: { ROUTE4ME_API_KEY: undefined } },
		{ name: "missing destination IDs", values: { ROUTE4ME_DESTINATION_IDS_JSON: undefined } },
		{ name: "malformed destination JSON", values: { ROUTE4ME_DESTINATION_IDS_JSON: "[" } },
		{ name: "empty destination array", values: { ROUTE4ME_DESTINATION_IDS_JSON: "[]" } },
		{ name: "string destination IDs", values: { ROUTE4ME_DESTINATION_IDS_JSON: '["12345"]' } },
		{ name: "fractional destination IDs", values: { ROUTE4ME_DESTINATION_IDS_JSON: "[1.5]" } },
		{ name: "missing status", values: { ROUTE4ME_STOP_STATUS: undefined } },
		{ name: "a route status instead of a stop status", values: { ROUTE4ME_STOP_STATUS: "started" } },
	]
	invalid.forEach((example) => {
		it(`rejects ${example.name} before a request`, async () => {
			const env = Object.freeze(Object.assign({}, environment, example.values))
			let error
			try {
				await main(env)
			} catch (err) {
				error = err
			}
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
		})
	})

	it("propagates provider failure to callers of the exported example", async () => {
		status = 403
		response = { message: "Forbidden" }
		let error
		try {
			await main(environment)
		} catch (err) {
			error = err
		}
		expect(error.name).to.equal("Route4MeApiError")
		helper.expectRequest(req, "POST", endpoint, {}, { destination_ids: [12345], status: "Completed" })
	})
})
