"use strict"

const assert = require("assert")
const sinon = require("sinon")

const today = Date.parse("2026-12-31T00:00:00Z") / 1000
const tomorrow = Date.parse("2027-01-01T00:00:00Z") / 1000
const sevenAM = 7 * 3600
const fiveThirtyAM = 5 * 3600 + 30 * 60

// Pickup/dropoff lets the service choose a date and time.
const examples = [
	["async-multiple-depot-multiple-driver", tomorrow, sevenAM],
	["bundled-addresses", tomorrow, fiveThirtyAM],
	["multiple-depot-multiple-driver-fine-tuning", tomorrow, sevenAM],
	["multiple-depot-multiple-driver-time-window", tomorrow, sevenAM],
	["multiple-depot-multiple-driver-with-24-stops-time-window", tomorrow, sevenAM],
	["multiple-depot-multiple-driver", tomorrow, sevenAM],
	["multiple-separate-depost-multiple-driver", tomorrow, sevenAM],
	["route-300-stops", today, sevenAM],
	["route-slowdown", tomorrow, sevenAM],
	["single-depot-multiple-driver-no-time-window", tomorrow, sevenAM],
	["single-depot-pickup-dropoff", undefined, undefined],
	["single-driver-multiple-time-windows", tomorrow, fiveThirtyAM],
	["single-driver-round-trip-generic", tomorrow, sevenAM],
	["single-driver-round-trip", tomorrow, sevenAM],
	["single-driver-route-10-stops", tomorrow, sevenAM],
	["single-driver-route-7-stops", tomorrow, sevenAM],
]

describe("standalone route optimization samples", () => {
	let now
	beforeEach(() => {
		now = sinon.stub(Date, "now").returns(Date.parse("2026-12-31T21:30:12.123Z"))
	})
	afterEach(() => now.restore())

	for (const [name, expectedDate, expectedTime] of examples) {
		const runExample = require("../../examples/RouteExamples/" + name)
		const args = name === "single-driver-route-7-stops" ? ["1234"] : []

		it(name + " preserves the route date, time and full SDK result", async () => {
			let complete
			const send = sinon.stub().returns(new Promise(resolve => { complete = resolve }))
			const client = { Routes: { routeexamples_optiomization: send } }
			let settled = false
			const pending = runExample(client, args).then(result => { settled = true; return result })

			await Promise.resolve()
			assert.strictEqual(send.callCount, 1)
			assert.strictEqual(settled, false)
			const payload = send.firstCall.args[0]
			assert.strictEqual(payload.parameters.route_date, expectedDate)
			assert.strictEqual(payload.parameters.route_time, expectedTime)
			if (name === "single-driver-route-7-stops") assert.strictEqual(payload.parameters.member_id, 1234)
			assert.ok(payload.addresses.length > 0)
			assert.ok(!("slow_downs" in payload.parameters))
			for (const address of payload.addresses) {
				for (const key of ["time_window_start2", "time_window_end2", "IsDepot", "CustomFields"]) {
					assert.ok(!(key in address))
				}
			}

			const response = { optimization_problem_id: "example", routes: [], extra: false }
			complete(response)
			assert.strictEqual(await pending, response)
		})

		it(name + " propagates the SDK rejection", async () => {
			const error = new Error("Example request failed")
			const send = sinon.stub().rejects(error)
			await assert.rejects(runExample({ Routes: { routeexamples_optiomization: send } }, args),
				failure => failure === error)
			assert.strictEqual(send.callCount, 1)
		})
	}

	it("requires an explicit member ID for the seven-stop example before making a request", async () => {
		const runExample = require("../../examples/RouteExamples/single-driver-route-7-stops")
		for (const args of [[], ["0"], ["1.5"], ["9007199254740992"], ["1234", "extra"]]) {
			await assert.rejects(runExample({}, args), RangeError)
		}
	})
})
