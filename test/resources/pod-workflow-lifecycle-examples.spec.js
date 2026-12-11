"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")

const examples = [
	{ name: "callback", operation: require("../../examples/PodWorkflow/full-flow"), promise: false },
	{ name: "promise chain", operation: require("../../examples/PodWorkflow/full-flow-promise"), promise: true },
	{ name: "async/await", operation: require("../../examples/PodWorkflow/full-flow-sync"), promise: true },
]

const workflowId = "synthetic-workflow"
const guid = "11111111-2222-3333-4444-555555555555"
const created = { data: { workflow_guid: guid, extra: { enabled: false, count: 0 } }, metadata: { next: null } }
const read = { data: { workflow_guid: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", extra: "read" }, total: 1 }
const updated = { data: { workflow_guid: "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", extra: "updated" }, warnings: [] }
const deleted = { status: true, data: null, metadata: { deleted: 1 } }

function expectedPayload() {
	return {
		workflow_id: workflowId, is_enabled: false, is_default: false, title: "Super title from 15",
		done_actions: [{ title: "Signee Name", type: "signeeName", required: true }],
		failed_actions: [{ title: "Signee Name Failed", type: "signeeName", required: false }],
	}
}

function controlledClient(promiseMode) {
	const calls = []
	const queued = []
	let waiting
	const resource = {}
	for (const method of ["addPodWorkflow", "getByGUID", "updateByGUID", "deleteByGUID"]) {
		resource[method] = (...args) => {
			let callback
			if (!promiseMode) {
				callback = args.pop()
				assert.strictEqual(typeof callback, "function", "The callback example must use SDK callbacks")
			} else {
				assert.notStrictEqual(typeof args[args.length - 1], "function", "The promise examples must use SDK promises")
			}
			const call = { method, args }
			let result
			if (promiseMode) {
				result = new Promise((resolve, reject) => { call.resolve = resolve; call.reject = reject })
			} else {
				call.resolve = value => callback(null, value)
				call.reject = error => callback(error)
			}
			calls.push(call)
			if (waiting) {
				const resolve = waiting
				waiting = undefined
				resolve(call)
			} else queued.push(call)
			return result
		}
	}
	return {
		client: { PodWorkflow: resource }, calls,
		next() {
			if (queued.length) return Promise.resolve(queued.shift())
			return new Promise(resolve => { waiting = resolve })
		},
	}
}

function observe(pending) {
	assert.ok(pending && typeof pending.then === "function", "The exported operation must return a promise")
	const observation = { settled: false }
	observation.result = pending.then(value => {
		observation.settled = true
		return { value }
	}, error => {
		observation.settled = true
		return { error }
	})
	return observation
}

async function expectCall(control, method, args) {
	const call = await control.next()
	assert.strictEqual(call.method, method)
	if (args) assert.deepStrictEqual(call.args, args)
	return call
}

describe("Standalone POD workflow lifecycle examples", () => {
	beforeEach(() => saMock.clearRoutes())
	afterEach(() => saMock.clearRoutes())

	for (const example of examples) {
		describe(example.name, () => {
			it("sends POST, GET, PUT and DELETE for only the created GUID and returns all responses", async () => {
				const client = new Route4Me("offline-pod-lifecycle-key", { promise: example.promise })
				const captured = []
				for (const [method, response] of [["POST", created], ["GET", read], ["PUT", updated], ["DELETE", deleted]]) {
					const mockMethod = method === "DELETE" ? "del" : method.toLowerCase()
					saMock[mockMethod]("*", req => {
						req.method = method
						captured.push(req)
						return { statusCode: 200, request: { url: req.url }, body: response }
					})
				}
				const args = Object.freeze([workflowId])
				const pending = example.operation(client, args)
				assert.ok(pending && typeof pending.then === "function")
				assert.deepStrictEqual(await pending, { created, read, updated, deleted })
				assert.deepStrictEqual(captured.map(req => req.method), ["POST", "GET", "PUT", "DELETE"])
				const base = client.baseUrl5() + "/api/v5.0/workflows"
				helper.expectRequest(captured[0], "POST", base, {}, expectedPayload())
				helper.expectRequest(captured[1], "GET", base + "/" + guid, {}, null)
				helper.expectRequest(captured[2], "PUT", base + "/" + guid, {},
					Object.assign(expectedPayload(), { title: "A new Super title from 15" }))
				helper.expectRequest(captured[3], "DELETE", base + "/" + guid, {}, null)
				assert.deepStrictEqual(args, [workflowId])
			})

			it("keeps the first payload unchanged and waits for final deletion before preserving all result references", async () => {
				const control = controlledClient(example.promise)
				const outcome = observe(example.operation(control.client, Object.freeze([workflowId])))
				const createCall = await expectCall(control, "addPodWorkflow", [expectedPayload()])
				const firstPayload = createCall.args[0]
				createCall.resolve(created)
				const readCall = await expectCall(control, "getByGUID", [guid])
				const readWithoutGuid = { data: { extra: null }, total: 0 }
				readCall.resolve(readWithoutGuid)
				const updateCall = await expectCall(control, "updateByGUID", [guid,
					Object.assign(expectedPayload(), { title: "A new Super title from 15" })])
				assert.notStrictEqual(updateCall.args[1], firstPayload)
				assert.deepStrictEqual(firstPayload, expectedPayload())
				const updatedWithoutGuid = { data: null, status: true }
				updateCall.resolve(updatedWithoutGuid)
				const deleteCall = await expectCall(control, "deleteByGUID", [guid])
				await Promise.resolve()
				assert.strictEqual(outcome.settled, false)
				deleteCall.resolve(deleted)
				const result = await outcome.result
				assert.strictEqual(result.value.created, created)
				assert.strictEqual(result.value.read, readWithoutGuid)
				assert.strictEqual(result.value.updated, updatedWithoutGuid)
				assert.strictEqual(result.value.deleted, deleted)
				assert.deepStrictEqual(firstPayload, expectedPayload())
				assert.strictEqual(control.calls.length, 4)
			})

			it("rejects missing or extra workflow IDs before accessing the SDK", async () => {
				for (const args of [undefined, [], [""], [" "], [null], [17], [workflowId, "extra"]]) {
					await assert.rejects(example.operation({}, args), RangeError)
				}
			})

			it("stops after creation when its returned GUID is missing or unsafe", async () => {
				const responses = [{}, { data: null }, { data: {} }]
				for (const value of [null, "", 17, ".", "..", "a/b", "a?query=1", "a#fragment", "a%2Fb", " leading", "a\nb", "a\n"]) {
					responses.push({ data: { workflow_guid: value } })
				}
				for (const response of responses) {
					const control = controlledClient(example.promise)
					const outcome = observe(example.operation(control.client, [workflowId]))
					const createCall = await expectCall(control, "addPodWorkflow")
					createCall.resolve(response)
					assert.ok((await outcome.result).error instanceof Error)
					assert.deepStrictEqual(control.calls.map(call => call.method), ["addPodWorkflow"])
				}
			})

			it("preserves a creation failure without attempting cleanup", async () => {
				const failure = new Error("Synthetic creation failure")
				const control = controlledClient(example.promise)
				const outcome = observe(example.operation(control.client, [workflowId]))
				const createCall = await expectCall(control, "addPodWorkflow")
				createCall.reject(failure)
				assert.strictEqual((await outcome.result).error, failure)
				assert.strictEqual(control.calls.length, 1)
			})

			for (const failedMethod of ["getByGUID", "updateByGUID"]) {
				for (const cleanupFails of [false, true]) {
					it("awaits " + (cleanupFails ? "failed" : "successful") + " cleanup after " + failedMethod + " fails", async () => {
						const failure = new Error("Synthetic " + failedMethod + " failure")
						const cleanupFailure = new Error("Synthetic cleanup failure")
						const control = controlledClient(example.promise)
						const outcome = observe(example.operation(control.client, [workflowId]))
						const createCall = await expectCall(control, "addPodWorkflow")
						createCall.resolve(created)
						const readCall = await expectCall(control, "getByGUID", [guid])
						if (failedMethod === "getByGUID") readCall.reject(failure)
						else {
							readCall.resolve(read)
							const updateCall = await expectCall(control, "updateByGUID")
							assert.strictEqual(updateCall.args[0], guid)
							updateCall.reject(failure)
						}
						const cleanup = await expectCall(control, "deleteByGUID", [guid])
						await Promise.resolve()
						assert.strictEqual(outcome.settled, false, "The operation must await cleanup")
						if (cleanupFails) cleanup.reject(cleanupFailure)
						else cleanup.resolve(deleted)
						const error = (await outcome.result).error
						if (cleanupFails) {
							assert.ok(error instanceof Error)
							assert.strictEqual(error.operationError, failure)
							assert.strictEqual(error.cleanupError, cleanupFailure)
						} else assert.strictEqual(error, failure)
						assert.deepStrictEqual(control.calls.map(call => call.method), failedMethod === "getByGUID"
							? ["addPodWorkflow", "getByGUID", "deleteByGUID"]
							: ["addPodWorkflow", "getByGUID", "updateByGUID", "deleteByGUID"])
					})
				}
			}

			it("preserves a final deletion failure and never retries that deletion", async () => {
				const failure = new Error("Synthetic final deletion failure")
				const control = controlledClient(example.promise)
				const outcome = observe(example.operation(control.client, [workflowId]))
				const createCall = await expectCall(control, "addPodWorkflow")
				createCall.resolve(created)
				const readCall = await expectCall(control, "getByGUID", [guid])
				readCall.resolve(read)
				const updateCall = await expectCall(control, "updateByGUID")
				assert.strictEqual(updateCall.args[0], guid)
				updateCall.resolve(updated)
				const deleteCall = await expectCall(control, "deleteByGUID", [guid])
				deleteCall.reject(failure)
				assert.strictEqual((await outcome.result).error, failure)
				assert.deepStrictEqual(control.calls.map(call => call.method),
					["addPodWorkflow", "getByGUID", "updateByGUID", "deleteByGUID"])
			})
		})
	}
})
