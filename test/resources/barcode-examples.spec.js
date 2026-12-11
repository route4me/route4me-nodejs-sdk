"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getBarcodes = require("../../examples/Barcodes/get-barcodes")
const saveBarcodes = require("../../examples/Barcodes/save-barcodes")

describe("Standalone barcode examples", () => {
	const routeId = "synthetic-route"
	const records = [{
		barcode: "0000123 & São", lat: 0, lng: -73.5,
		timestamp_date: 123, timestamp_utc: 456, scanned_at: "2026-01-02 03:04:05",
		scan_type: "QR-code", extra: { missing: null, scanned: false, count: 0 },
	}]
	const recordsJson = JSON.stringify(records)
	const response = { data: records, next_cursor: "next/0002", extra: { missing: null, count: 0 } }
	let client
	let captured
	let requests

	beforeEach(() => {
		saMock.clearRoutes()
		client = new Route4Me("offline-barcode-example-key", { promise: true })
		captured = undefined
		requests = 0
	})
	afterEach(() => saMock.clearRoutes())

	function respond(method, result) {
		saMock[method.toLowerCase()]("*", req => {
			captured = req
			captured.method = method
			requests += 1
			return { body: result }
		})
	}

	for (const cursor of [undefined, " 0001 & +/São "]) {
		it("gets one page " + (cursor === undefined ? "without" : "with") + " a cursor and preserves the complete response", async () => {
			respond("GET", response)
			const args = Object.freeze(cursor === undefined ? [routeId, "17", "10"] : [routeId, "17", "10", cursor])
			assert.deepStrictEqual(await getBarcodes(client, args), response)
			const query = { route_id: routeId, route_destination_id: "17", limit: "10" }
			if (cursor !== undefined) query.cursor = cursor
			helper.expectRequest(captured, "GET", client.baseUrl5() + "/api/v5.0/address-barcodes", query, null)
			assert.deepStrictEqual(args, cursor === undefined ? [routeId, "17", "10"] : [routeId, "17", "10", cursor])
			assert.strictEqual(requests, 1, "A returned cursor must not start another request")
		})
	}

	it("saves the selected destination's complete barcode payload and preserves the result", async () => {
		const result = { status: true, data: records, extra: { saved: 1 } }
		respond("POST", result)
		const args = Object.freeze([routeId, "17", recordsJson])
		assert.deepStrictEqual(await saveBarcodes(client, args), result)
		helper.expectRequest(captured, "POST", client.baseUrl5() + "/api/v5.0/address-barcodes", {}, {
			route_id: routeId, route_destination_id: 17, barcodes: records,
		})
		assert.deepStrictEqual(args, [routeId, "17", recordsJson])
		assert.strictEqual(requests, 1)
	})

	const operations = [
		{ operation: getBarcodes, method: "get", args: [routeId, "17", "10"], expected: [routeId, 17, 10, null] },
		{
			operation: saveBarcodes, method: "save", args: [routeId, "17", recordsJson],
			expected: [{ route_id: routeId, route_destination_id: 17, barcodes: records }],
		},
	]
	for (const { operation, method, args, expected } of operations) {
		it(operation.name + " waits for completion and returns the same result", async () => {
			let complete
			let settled = false
			const stubClient = { AddressBarcodes: { [method]: (...actual) => {
				assert.deepStrictEqual(actual, expected)
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = operation(stubClient, Object.freeze(args.slice())).then(result => { settled = true; return result })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(response)
			assert.strictEqual(await pending, response)
		})

		it(operation.name + " propagates the same rejection", async () => {
			const failure = new Error("Synthetic barcode request failure")
			const stubClient = { AddressBarcodes: { [method]: () => Promise.reject(failure) } }
			await assert.rejects(operation(stubClient, args), error => error === failure)
		})
	}

	it("rejects invalid read arguments before calling the SDK", async () => {
		const invalid = [[], [routeId, "17"], [" ", "17", "10"], [routeId, "17", "10", 123],
			[routeId, "17", "10", "cursor", "extra"]]
		for (const value of ["", "0", "-1", "1.5", "1e2", "9007199254740992"]) {
			invalid.push([routeId, value, "10"], [routeId, "17", value])
		}
		for (const args of invalid) await assert.rejects(getBarcodes({}, args), RangeError)
	})

	it("rejects invalid save arguments before calling the SDK", async () => {
		const invalid = [[], [" ", "17", recordsJson], [routeId, "17", recordsJson, "extra"]]
		for (const value of ["", "0", "-1", "1.5", "1e2", "9007199254740992"]) {
			invalid.push([routeId, value, recordsJson])
		}
		for (const json of [undefined, "", "{", "null", "{}", "false", "17", "[null]", "[[]]", "[1]", '["barcode"]']) {
			invalid.push([routeId, "17", json])
		}
		for (const args of invalid) await assert.rejects(saveBarcodes({}, args), RangeError)
	})
})
