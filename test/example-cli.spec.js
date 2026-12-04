"use strict"

const assert = require("assert")
const sinon = require("sinon")
const run = require("../examples/run-example")
const { run: runOrder } = require("../examples/Orders/order-example")

describe("example command output", () => {
	let previousKey
	let previousExitCode
	let output
	let error

	beforeEach(() => {
		previousKey = process.env.ROUTE4ME_API_KEY
		previousExitCode = process.exitCode
		process.env.ROUTE4ME_API_KEY = "offline-example-key"
		output = sinon.stub(console, "log")
		error = sinon.stub(console, "error")
	})

	afterEach(() => {
		output.restore()
		error.restore()
		process.exitCode = previousExitCode
		if (previousKey === undefined) delete process.env.ROUTE4ME_API_KEY
		else process.env.ROUTE4ME_API_KEY = previousKey
	})

	it("prints an empty successful response as JSON", async () => {
		await run(() => Promise.resolve([]))
		assert(output.calledOnceWithExactly("[]"))
		assert.strictEqual(error.called, false)
	})

	it("marks a rejected order command as failed without exposing request details", async () => {
		await runOrder(() => Promise.reject(new Error("internal request details")))
		assert.strictEqual(process.exitCode, 1)
		assert(error.calledOnceWithExactly("The order request failed."))
		assert.strictEqual(output.called, false)
	})

	it("requires a configured key before starting a request", async () => {
		delete process.env.ROUTE4ME_API_KEY
		const operation = sinon.spy()
		await run(operation)
		assert.strictEqual(operation.called, false)
		assert.strictEqual(process.exitCode, 1)
		assert(error.calledOnceWithExactly("Set ROUTE4ME_API_KEY before running this example."))
	})
})
