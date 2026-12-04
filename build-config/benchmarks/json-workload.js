"use strict"

const sizes = [1024, 100 * 1024, 10 * 1024 * 1024]

function repetitions(bytes) {
	return {
		warmup: Math.max(1, Math.min(20, Math.floor(1024 * 1024 / bytes))),
		iterations: Math.max(3, Math.min(100, Math.floor(10 * 1024 * 1024 / bytes))),
	}
}

function build(targetBytes, seed) {
	let state = seed >>> 0
	const payload = {
		parameters: { route_name: "Synthetic München 東京 😀" }, addresses: [],
		custom_data: { empty: {}, padding: "" },
	}
	let bytes = Buffer.byteLength(JSON.stringify(payload), "utf8")
	for (let index = 0; ; index++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0
		const record = {
			route_destination_id: String(1000000 + index), address: `東京 Straße 😀 ${state}`,
			lat: 0, lng: 0,
			custom_data: { null_value: null, false_value: false, zero: 0, empty_text: "",
				empty_list: [], empty_object: {}, numeric_id: "9007199254740993",
				large_number: 1e100, escaped: "line\n\"quoted\"\\path", omitted: undefined },
		}
		const addedBytes = Buffer.byteLength(JSON.stringify(record), "utf8") + (index ? 1 : 0)
		if (bytes + addedBytes > targetBytes) break
		payload.addresses.push(record)
		bytes += addedBytes
	}
	payload.custom_data.padding = "x".repeat(targetBytes - bytes)
	return { payload, expectedBody: Buffer.from(JSON.stringify(payload), "utf8") }
}

module.exports = { sizes, repetitions, build }
