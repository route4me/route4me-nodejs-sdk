"use strict"

const assert = require("assert")
const addDeleteSchedule = require("../../examples/Schedules/add-delete-schedule")

const routeId = "disposable-route"
const args = [routeId, "--delete-all-route-schedules"]
const steps = ["addSchedule", "addRouteSchedule", "getRouteSchedule", "deleteRouteSchedules"]
const created = { data: [{ schedule_uid: "schedule-123" }] }

describe("route schedule lifecycle example", () => {
	it("waits for every request and reports each response from its own step", async () => {
		const calls = []
		const complete = []
		const schedules = {}
		for (const step of steps) {
			schedules[step] = input => {
				calls.push({ step, input })
				return new Promise(resolve => complete.push(resolve))
			}
		}
		const expectedInputs = [
			{ name: "Example schedule", schedule_blacklist: [], schedule: JSON.stringify({ enabled: true, mode: "daily", daily: { every: 2 }, from: "2027-01-01", timestamp: 1798761600 }), timezone: "UTC" },
			{ route_id: routeId, schedule_uid: "schedule-123" },
			routeId,
			routeId,
		]
		const attached = { data: [{ route_id: routeId, schedule_uid: "schedule-123" }] }
		const routeSchedule = { data: { route_id: routeId } }
		const responses = [created, attached, routeSchedule, true]

		let finished = false
		const pending = addDeleteSchedule({ Schedules: schedules }, args).then(result => {
			finished = true
			return result
		})
		for (const [index, step] of steps.entries()) {
			assert.strictEqual(finished, false)
			assert.strictEqual(calls.length, index + 1)
			assert.deepStrictEqual(calls[index], { step, input: expectedInputs[index] })
			complete[index](responses[index])
			await Promise.resolve()
		}
		assert.deepStrictEqual(await pending, { created, attached, routeSchedule, removed: true })
	})

	for (const [index, failedStep] of steps.entries()) {
		it("propagates a failure from " + failedStep + " and stops the sequence", async () => {
			const calls = []
			const schedules = {}
			const failure = new Error("Example request failed")
			for (const step of steps) {
				schedules[step] = () => {
					calls.push(step)
					return step === failedStep ? Promise.reject(failure) : Promise.resolve(created)
				}
			}
			await assert.rejects(addDeleteSchedule({ Schedules: schedules }, args), error => error === failure)
			assert.deepStrictEqual(calls, steps.slice(0, index + 1))
		})
	}

	it("stops before attaching when creation returns no schedule UID", async () => {
		for (const response of [null, { data: [] }, { data: [{}] }, { data: [{ schedule_uid: " " }] }]) {
			const client = { Schedules: { addSchedule: () => Promise.resolve(response) } }
			await assert.rejects(addDeleteSchedule(client, args), /did not contain a schedule UID/)
		}
	})

	it("rejects invalid arguments before accessing the SDK", async () => {
		for (const input of [[], [routeId], [" ", args[1]], ["bad/id", args[1]], [routeId, "delete"],
			[...args, "extra"]]) {
			await assert.rejects(addDeleteSchedule({}, input), RangeError)
		}
	})
})
