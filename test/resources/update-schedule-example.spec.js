"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")
const updateSchedule = require("../../examples/Schedules/update-schedule")

describe("Recurring schedule update example", () => {
	afterEach(() => mock.clearRoutes())

	it("uses the supplied ID and preserves the schedule payload and response", async () => {
		let sent
		const result = { data: { schedule_uid: "demo" } }
		mock.put("*", req => {
			sent = req
			return { body: result }
		})
		const client = route4me("example", { baseUrl5: "https://schedule.example/modules", promise: true })
		const data = { name: "Daily", schedule: '{"enabled":true,"mode":"daily"}', schedule_blacklist: [], timezone: "UTC" }
		assert.deepStrictEqual(await updateSchedule(client.Schedules, "demo", JSON.stringify(data)), result)
		assert.strictEqual(sent.url, "https://schedule.example/modules/api/v5.0/recurring-routes/schedules/demo")
		assert.deepStrictEqual(sent.body, data)
	})

	it("rejects missing IDs and malformed input before calling the SDK", async () => {
		await assert.rejects(updateSchedule({}, "", "{}"), /schedule ID/)
		await assert.rejects(updateSchedule({}, "demo", "invalid"), SyntaxError)
		await assert.rejects(updateSchedule({}, "demo", "[]"), /JSON object/)
	})

	it("propagates request failures", async () => {
		const failure = new Error("Request failed")
		const schedules = { updateSchedule: async () => { throw failure } }
		await assert.rejects(updateSchedule(schedules, "demo", "{}"), failure)
	})
})
