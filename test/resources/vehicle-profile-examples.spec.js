"use strict"

const assert = require("assert")
const create = require("../../examples/VehicleProfiles/create")
const list = require("../../examples/VehicleProfiles/list")
const get = require("../../examples/VehicleProfiles/get")
const update = require("../../examples/VehicleProfiles/update")
const remove = require("../../examples/VehicleProfiles/delete")

describe("Vehicle profile examples", () => {
	const cases = [
		[create, ["42", "Van"], "createProfile", [{ root_member_id: 42, name: "Van", is_predefined: false }]],
		[list, [], "getProfiles", [{ page: 1, per_page: 20 }]],
		[list, ["3"], "getProfiles", [{ page: 3, per_page: 20 }]],
		[get, ["a"], "getProfile", ["a"]],
		[update, ["a", "B"], "updateProfile", ["a", { name: "B" }]],
		[remove, ["b"], "deleteProfile", ["b"]],
	]

	for (const [example, params, method, expected] of cases) {
		it(method + " handles " + JSON.stringify(params), async () => {
			const reply = { data: [] }
			const vehicles = { [method]: async (...actual) => {
				assert.deepStrictEqual(actual, expected)
				return reply
			} }
			assert.strictEqual(await example(vehicles, params), reply)
		})
	}

	it("rejects missing write targets and invalid paging before accessing the SDK", async () => {
		await assert.rejects(create({}, ["-1", "Van"]), RangeError)
		await assert.rejects(remove({}, []), RangeError)
		await assert.rejects(update({}, ["id"]), RangeError)
		await assert.rejects(list({}, ["0"]), RangeError)
	})
})
