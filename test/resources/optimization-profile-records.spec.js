"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")

describe("Optimization profile records", () => {
	const baseUrl5 = "https://profiles.example/modules"
	const profileId = "sample/profile"
	const body = Object.freeze({ profile_name: "Example" })
	const reply = { data: { id: "id", profile_name: "Example" } }
	let requests

	beforeEach(() => {
		requests = []
		for (const verb of ["get", "put", "del"]) {
			mock[verb]("*", req => {
				requests.push({ req, verb })
				return { body: reply }
			})
		}
	})
	afterEach(() => mock.clearRoutes())

	const cases = [
		{ name: "getById", verb: "get", args: [profileId] },
		{ name: "updateById", verb: "put", args: [profileId, body] },
		{ name: "removeById", verb: "del", args: [profileId] },
	]

	for (const operation of cases) {
		it(operation.name + " uses bearer auth and an encoded ID", async () => {
			const sdk = route4me("example", { baseUrl5, promise: true })
			assert.deepStrictEqual(await sdk.OptimizationProfiles[operation.name](...operation.args), reply)
			const { req, verb } = requests[0]
			assert.strictEqual(verb, operation.verb)
			assert.strictEqual(req.url, baseUrl5 + "/api/v5.0/optimization-profiles/sample%2Fprofile")
			assert.deepStrictEqual(req.query, {})
			assert.strictEqual(req.headers.authorization, "Bearer example")
			if (operation.verb === "put") {
				assert.deepStrictEqual(req.body, body)
			} else {
				// The transport mock keeps an empty object when send() is omitted.
				assert.deepStrictEqual(req.body, {})
			}
		})
	}

	it("delivers the original result through a callback", done => {
		route4me("example").OptimizationProfiles.getById(profileId, (err, value) => {
			if (err) return done(err)
			assert.deepStrictEqual(value, reply)
			done()
		})
	})

	it("rejects empty IDs and invalid update bodies before sending a request", async () => {
		const profiles = route4me("example", { promise: true }).OptimizationProfiles
		await assert.rejects(profiles.getById(" "), /profile ID/)
		await assert.rejects(profiles.removeById(".."), /profile ID/)
		await assert.rejects(profiles.updateById(profileId, []), /profile object/)
		assert.strictEqual(requests.length, 0)
	})

	it("propagates application validator errors", async () => {
		const failure = new Error("Unexpected profile")
		const sdk = route4me("example", { promise: true, validate: () => failure })
		await assert.rejects(sdk.OptimizationProfiles.getById(profileId), failure)
	})
})
