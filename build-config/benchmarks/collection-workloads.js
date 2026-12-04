"use strict"

const names = ["address-ids-mixed", "address-ids-edge", "route-resequence"]

function random(seed) {
	let state = seed >>> 0
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0
		return state
	}
}

// Synthetic fixtures only. Construct the expected request separately from the SDK.
function build(name, size, seed) {
	const next = random(seed)
	if (name === "route-resequence") {
		const sequences = Array.from({ length: size }, (_, index) => index + 1)
		for (let index = size - 1; index > 0; index--) {
			const other = next() % (index + 1)
			const value = sequences[index]
			sequences[index] = sequences[other]
			sequences[other] = value
		}
		const order = {}
		const addresses = []
		for (let index = 0; index < size; index++) {
			const id = 1000000 + index
			order[id] = index % 2 ? String(sequences[index]) : sequences[index]
			addresses.push({ route_destination_id: id, sequence_no: sequences[index] })
		}
		return {
			resource: "Routes", method: "resequence", input: { order }, outputRecords: size,
			expected: { method: "PUT", path: "/api.v4/route.php", qs: { route_id: "synthetic-route" },
				body: { addresses }, validationContext: "Routes.Route" },
		}
	}
	if (name !== "address-ids-mixed" && name !== "address-ids-edge") throw new Error("Unknown workload")
	const ids = new Array(size)
	const expectedIds = []
	for (let index = 0; index < size; index++) {
		const id = 1000000 + next() % 1000000
		if (name === "address-ids-mixed") {
			ids[index] = index % 2 ? String(id) : id
			expectedIds.push(id)
			continue
		}
		switch (index % 10) {
		case 0: ids[index] = id; expectedIds.push(id); break
		case 1: ids[index] = String(id); expectedIds.push(id); break
		case 2: ids[index] = ` ${id} `; expectedIds.push(id); break
		case 3: ids[index] = ids[0]; expectedIds.push(ids[0]); break // Preserve duplicates.
		case 4: ids[index] = undefined; break // Missing ID.
		case 5: break // Preserve a sparse hole, distinct from explicit undefined.
		case 6: ids[index] = null; expectedIds.push(0); break // Existing Number coercion.
		case 7: ids[index] = ""; expectedIds.push(0); break
		case 8: ids[index] = "not-an-id"; break
		case 9: ids[index] = { missing_id: true, nested: { record: index } }; break
		}
	}
	const options = { offset: 0, limit: size, fields: "address_id,address_1" }
	return {
		resource: "AddressBook", method: "list", input: { ids, options }, outputRecords: expectedIds.length,
		expected: { method: "GET", path: "/api.v4/address_book.php",
			qs: { address_id: expectedIds.join(","), ...options }, body: undefined,
			validationContext: "AddressBook.AddressBookSearchResult" },
	}
}

module.exports = { names, build }
