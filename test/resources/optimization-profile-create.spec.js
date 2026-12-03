"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")

describe("Optimization profile creation", () => {
	const path = "/api/v5.0/optimization-profiles"
	const profile = Object.freeze({
		profile_name: " Morning deliveries ",
		is_default: false,
		max_stops_count: 0,
		optimization_type: "multi",
		avoidance_zones_ids: Object.freeze(["zone-one", "zone-two"]),
		additional_settings: Object.freeze({ enabled: false, value: null }),
	})
	const reply = { data: { id: "new-profile", profile_name: profile.profile_name }, meta: { created: true } }
	let requests

	beforeEach(() => {
		requests = []
		mock.post("*", req => {
			requests.push(req)
			return { body: reply }
		})
	})
	afterEach(() => mock.clearRoutes())

	it("uses the production V5 collection, JSON and bearer auth without a query key", async () => {
		const client = route4me("test-key", { promise: true })
		assert.deepStrictEqual(await client.OptimizationProfiles.create(profile), reply)
		assert.strictEqual(requests.length, 1)
		assert.strictEqual(requests[0].url, "https://wh.route4me.com/modules" + path)
		assert.strictEqual(requests[0].headers.authorization, "Bearer test-key")
		assert.strictEqual(requests[0].headers["content-type"], "application/json")
		assert.deepStrictEqual(requests[0].query, {})
		assert.deepStrictEqual(requests[0].body, profile)
	})

	it("honors a configured V5 base URL", async () => {
		const baseUrl5 = "https://profiles.example/modules"
		await route4me("test-key", { baseUrl5, promise: true }).OptimizationProfiles.create(profile)
		assert.strictEqual(requests[0].url, baseUrl5 + path)
		assert.strictEqual(requests[0].headers.authorization, "Bearer test-key")
		assert.deepStrictEqual(requests[0].query, {})
	})

	it("preserves nested settings, false and zero values without changing frozen input", async () => {
		await route4me("test-key", { promise: true }).OptimizationProfiles.create(profile)
		assert.strictEqual(requests[0].body.profile_name, " Morning deliveries ")
		assert.strictEqual(requests[0].body.is_default, false)
		assert.strictEqual(requests[0].body.max_stops_count, 0)
		assert.deepStrictEqual(requests[0].body.additional_settings, { enabled: false, value: null })
		assert.deepStrictEqual(profile.avoidance_zones_ids, ["zone-one", "zone-two"])
	})

	it("returns the full response through a callback", done => {
		route4me("test-key").OptimizationProfiles.create(profile, (err, result) => {
			if (err) return done(err)
			assert.deepStrictEqual(result, reply)
			done()
		})
	})

	for (const invalid of [undefined, null, [], "profile"]) {
		it("rejects an invalid profile object: " + String(invalid), async () => {
			const profiles = route4me("test-key", { promise: true }).OptimizationProfiles
			await assert.rejects(profiles.create(invalid), /profile object/)
			assert.strictEqual(requests.length, 0)
		})
	}

	for (const invalid of [undefined, "", " \t ", 42]) {
		it("rejects an invalid profile_name: " + String(invalid), async () => {
			const profiles = route4me("test-key", { promise: true }).OptimizationProfiles
			await assert.rejects(profiles.create({ profile_name: invalid }), /profile_name/)
			assert.strictEqual(requests.length, 0)
		})
	}

	it("reports invalid input through a callback before sending", done => {
		route4me("test-key").OptimizationProfiles.create({}, err => {
			assert(err instanceof TypeError)
			assert.match(err.message, /profile_name/)
			assert.strictEqual(requests.length, 0)
			done()
		})
	})

	it("preserves application response validation", async () => {
		const failure = new Error("Rejected profile response")
		const client = route4me("test-key", { promise: true, validate: () => failure })
		await assert.rejects(client.OptimizationProfiles.create(profile), failure)
	})

	it("provides an inert example that returns the original operation result", () => {
		const createProfile = require("../../code-examples/optimization-profile-create")
		assert.strictEqual(requests.length, 0)
		const result = Promise.resolve(reply)
		const client = { OptimizationProfiles: { create: value => {
			assert.strictEqual(value, profile)
			return result
		} } }
		assert.strictEqual(createProfile(client, profile), result)
	})
})
