"use strict"

const assert = require("assert")
const create = require("../../examples/VehicleCapacityProfiles/create")
const list = require("../../examples/VehicleCapacityProfiles/list")
const get = require("../../examples/VehicleCapacityProfiles/get")
const update = require("../../examples/VehicleCapacityProfiles/update")
const remove = require("../../examples/VehicleCapacityProfiles/delete")

describe("Vehicle capacity profile examples", () => {
	const cases = [
		[create, ["Van", "750"], "createCapacityProfiles", [{ name: "Van", max_weight: 750, max_weight_unit: "kg" }]],
		[list, [], "listCapacityProfiles", [{ page: 1, per_page: 20 }]],
		[list, ["2"], "listCapacityProfiles", [{ page: 2, per_page: 20 }]],
		[get, ["example"], "getCapacityProfiles", ["example"]],
		[update, ["example", "New name"], "updateCapacityProfiles", ["example", { name: "New name" }]],
		[remove, ["example"], "deleteCapacityProfiles", ["example"]],
	]

	for (const [example, args, method, expected] of cases) {
		it(method + " receives " + JSON.stringify(args), async () => {
			const response = { data: [] }
			const vehicles = { [method]: async (...actual) => {
				assert.deepStrictEqual(actual, expected)
				return response
			} }
			assert.strictEqual(await example(vehicles, args), response)
		})
	}

	it("requires explicit inputs for mutations and rejects invalid pages", async () => {
		await assert.rejects(create({}, ["Van", "-1"]), RangeError)
		await assert.rejects(update({}, ["example"]), RangeError)
		await assert.rejects(remove({}, []), RangeError)
		await assert.rejects(list({}, ["0"]), RangeError)
	})
})
