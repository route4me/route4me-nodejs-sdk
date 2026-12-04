"use strict"

const assert = require("assert")
const addRouteNote = require("../../examples/Notes/add-route-notes")

describe("Standalone route note example", () => {
	const args = [" synthetic-route ", "17", " Delivery receipt & details ", "android_phone", "0", "-73.5"]
	const expected = {
		routeId: "synthetic-route", addressId: 17, note: " Delivery receipt & details ",
		deviceType: "android_phone", deviceLatitude: 0, deviceLongitude: -73.5, type: "web",
	}
	const response = { status: true, note: { note_id: 42, custom_data: { code: "0001", missing: null } } }

	for (const file of [undefined, "synthetic receipt.bin"]) {
		it("forwards " + (file === undefined ? "text without an attachment" : "text and the supplied attachment path"), async () => {
			const inputs = Object.freeze(file === undefined ? args.slice() : args.concat(file))
			let calls = 0
			const client = { Notes: { create: async data => {
				calls++
				assert.deepStrictEqual(data, file === undefined ? expected : Object.assign({}, expected, { file }))
				return response
			} } }
			assert.strictEqual(await addRouteNote(client, inputs), response)
			assert.strictEqual(calls, 1)
		})
	}

	it("waits for the SDK response before completing", async () => {
		let complete
		let settled = false
		const client = { Notes: { create: () => new Promise(resolve => { complete = resolve }) } }
		const pending = addRouteNote(client, args).then(result => { settled = true; return result })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		complete(response)
		assert.strictEqual(await pending, response)
	})

	it("preserves SDK failures for text-only and attached notes", async () => {
		for (const inputs of [args, args.concat("synthetic receipt.bin")]) {
			const failure = new Error("The offline note request failed")
			let fail
			const client = { Notes: { create: () => new Promise((resolve, reject) => { fail = reject }) } }
			const rejected = assert.rejects(addRouteNote(client, inputs), error => error === failure)
			await Promise.resolve()
			fail(failure)
			await rejected
		}
	})

	it("rejects missing, invalid and extra inputs before calling the SDK", async () => {
		const invalid = [[], args.slice(0, 5), args.concat(""), args.concat("receipt.bin", "extra")]
		for (const [index, value] of [[0, " "], [1, "0"], [1, "1.5"], [1, "9007199254740992"],
			[2, " "], [3, ""], [4, ""], [4, "91"], [4, "NaN"], [5, "-181"], [5, "Infinity"]]) {
			const inputs = args.slice()
			inputs[index] = value
			invalid.push(inputs)
		}
		for (const inputs of invalid) await assert.rejects(addRouteNote({}, inputs), RangeError)
	})
})
