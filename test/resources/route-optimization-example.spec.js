"use strict"

const assert = require("assert")
const sinon = require("sinon")
const createRouteOptimization = require("../../examples/RouteExamples/example-optimization")

describe("New York route optimization example", () => {
	let now

	beforeEach(() => {
		now = sinon.stub(Date, "now")
	})
	afterEach(() => {
		now.restore()
	})

	for (const [today, tomorrow] of [
		["2024-02-28T18:03:05.999Z", "2024-02-29T00:00:00.000Z"],
		["2026-12-31T23:59:59.999Z", "2027-01-01T00:00:00.000Z"],
	]) {
		it("sends tomorrow's UTC date in Unix seconds from " + today, async () => {
			now.returns(Date.parse(today))
			const response = { optimization_problem_id: "example", routes: [{ id: "one" }], extra: false }
			const send = sinon.stub().resolves(response)
			const client = { Routes: { routeexamples_optiomization: send } }
			assert.strictEqual(await createRouteOptimization(client), response)
			assert.strictEqual(send.callCount, 1)
			const payload = send.firstCall.args[0]
			assert.deepStrictEqual(payload.parameters, {
				algorithm_type: 1,
				route_name: "Single Driver Round Trip Customer Case",
				route_date: Date.parse(tomorrow) / 1000,
				route_time: 25200,
				optimize: "Distance",
				distance_unit: "mi",
				device_type: "web",
			})
			assert.strictEqual(payload.addresses.length, 9)
			assert.deepStrictEqual(payload.addresses[0], {
				address: "754 5th Ave New York, NY 10019",
				alias: "Bergdorf Goodman", is_depot: true, lat: 40.7636197, lng: -73.9744388, time: 0,
			})
			assert.strictEqual(payload.addresses[8].alias, "Verizon Wireless")
		})
	}

	it("remains pending until the optimization response arrives", async () => {
		now.returns(Date.UTC(2026, 5, 25))
		let complete
		const delayed = new Promise(resolve => { complete = resolve })
		const client = { Routes: { routeexamples_optiomization: () => delayed } }
		let settled = false
		const pending = createRouteOptimization(client).then(value => { settled = true; return value })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		const response = { routes: [], diagnostics: { warnings: [] } }
		complete(response)
		assert.strictEqual(await pending, response)
	})

	it("propagates the original SDK failure", async () => {
		now.returns(Date.UTC(2026, 5, 25))
		const error = new Error("Example optimization failed")
		const client = { Routes: { routeexamples_optiomization: () => Promise.reject(error) } }
		await assert.rejects(createRouteOptimization(client), failure => failure === error)
	})

	it("rejects unexpected arguments before creating an optimization", async () => {
		await assert.rejects(createRouteOptimization({}, ["extra"]), RangeError)
	})
})
