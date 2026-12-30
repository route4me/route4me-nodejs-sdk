"use strict"

const assert = require("assert")
const addRouteBreak = require("../../examples/Routes/add-route-break")

describe("Runnable route-break example", () => {
	const modes = {
		elapsed: "certain_number_of_total_elapsed_time",
		travel: "certain_number_of_travel_time",
		service: "certain_number_of_service_time",
		locations: "certain_number_of_locations",
	}

	for (const mode of Object.keys(modes)) {
		it("adds the " + mode + " break without replacing existing breaks", async () => {
			const reply = { status: true }
			const routes = { routeBreaks: async payload => {
				assert.deepStrictEqual(payload, {
					route_id: ["sample"],
					breaks: [{ type: modes[mode], duration: 900, params: [3] }],
					replace_existing_breaks: false,
				})
				return reply
			} }
			assert.strictEqual(await addRouteBreak(routes, ["sample", mode, "900", "3"]), reply)
		})
	}

	it("rejects missing, unknown and non-positive inputs before calling the SDK", async () => {
		for (const args of [[], ["id", "other", "10", "3"], ["id", "elapsed", "0", "3"]]) {
			await assert.rejects(addRouteBreak({}, args), /Supply a route ID/)
		}
	})
})
