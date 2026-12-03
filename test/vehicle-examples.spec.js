"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("./helper")

const apiKey = "11111111111111111111111111111111"
const vehicleId = "004ADB6E1335BA6BCE4FB8A89E63110000"
const otherId = "004ADB6E1335BA6BCE4FB8A89E63110001"
const base = "https://wh.route4me.com/modules/api/v5.0/vehicles"
const updates = [{ vehicle_id: vehicleId, vehicle_alias: "Updated van", is_operational: false }]
const environment = Object.freeze({
	ROUTE4ME_API_KEY: apiKey,
	ROUTE4ME_VEHICLE_ID: vehicleId,
	ROUTE4ME_JOB_ID: "job-123",
	ROUTE4ME_LICENSE_PLATE: "DEMO123",
	ROUTE4ME_VEHICLE_IDS_JSON: JSON.stringify([vehicleId, otherId]),
	ROUTE4ME_VEHICLES_JSON: JSON.stringify(updates),
})
const indexedIds = { "vehicle_ids%5B0%5D": vehicleId, "vehicle_ids%5B1%5D": otherId }
const cases = [
	{ file: "list", method: "GET", path: "", options: { page: 2, per_page: 25 }, query: { page: "2", per_page: "25" } },
	{ file: "create", method: "POST", path: "", body: { vehicle_alias: "New van", fuel_type: "diesel", is_operational: false } },
	{ file: "delete", method: "DELETE", path: `/${vehicleId}` },
	{ file: "get", method: "GET", path: `/${vehicleId}` },
	{ file: "update", method: "PATCH", path: `/${vehicleId}`, body: { vehicle_alias: "Updated van", is_operational: false } },
	{ file: "get-track", method: "GET", path: `/${vehicleId}/track`, options: { start: "2027-01-01", end: "2027-01-02" }, query: { start: "2027-01-01", end: "2027-01-02" } },
	{ file: "search", method: "POST", path: "/search", body: { vehicle_ids: [vehicleId, otherId], lat: 0, lng: 0 } },
	{ file: "assign", method: "POST", path: "/assign", body: { vehicle_id: vehicleId, assigned_member_id: 12345, expires_at: 1893456000, "force-assignment": false } },
	{ file: "bulk-activate", method: "POST", path: "/bulk/activate", query: indexedIds },
	{ file: "bulk-deactivate", method: "POST", path: "/bulk/deactivate", query: indexedIds },
	{ file: "bulk-delete", method: "POST", path: "/bulk/delete", query: indexedIds },
	{ file: "bulk-restore", method: "POST", path: "/bulk/restore", query: indexedIds },
	{ file: "bulk-update", method: "POST", path: "/bulk/update", body: { vehicles: updates } },
	{ file: "execute", method: "POST", path: "/execute", body: { vehicle_id: vehicleId, lat: 0, lng: 0 } },
	{
		file: "list-paginated", method: "GET", path: "/paginate",
		options: { page: 2, per_page: 25, show: "active", search_query: "Van & Depot", order_by: [["vehicle_alias", "asc"]] },
		query: { page: "2", per_page: "25", show: "active", search_query: "Van%20%26%20Depot", "order_by%5B0%5D%5B0%5D": "vehicle_alias", "order_by%5B0%5D%5B1%5D": "asc" },
	},
	{ file: "job-result", method: "GET", path: "/job-tracker/result/job-123" },
	{ file: "job-status", method: "GET", path: "/job-tracker/status/job-123" },
	{ file: "get-profile-by-license", method: "GET", path: "/license", query: { vehicle_license_plate: "DEMO123" } },
	{ file: "sync-pending", method: "POST", path: "/sync/pending", body: { vehicle_alias: "Telematics van", r4m_telematics_gateway_connection_id: 123, r4m_telematics_gateway_vehicle_id: 456 } },
]

describe(helper.toSuiteName(__filename), () => {
	let requests
	let response
	let status
	beforeEach(() => {
		requests = []
		response = { data: { vehicle_id: vehicleId } }
		status = 200
		const methods = { get: "GET", post: "POST", patch: "PATCH", del: "DELETE" }
		Object.keys(methods).forEach((verb) => {
			saMock[verb]("*", (r) => {
				r.method = methods[verb]
				requests.push(r)
				return { status, body: response }
			})
		})
	})
	afterEach(() => saMock.clearRoutes())

	cases.forEach((example) => {
		it(`${example.file} is inert on import and sends the documented request when invoked`, async () => {
			const main = require(`../examples/Vehicles/${example.file}`)
			expect(requests).to.have.length(0)
			const env = Object.freeze(Object.assign({}, environment, {
				ROUTE4ME_OPTIONS_JSON: example.options && JSON.stringify(example.options),
				ROUTE4ME_PAYLOAD_JSON: example.body && JSON.stringify(example.body),
			}))
			const original = Object.assign({}, env)
			const result = await main(env)
			expect(result).to.deep.equal(response)
			expect(requests).to.have.length(1)
			helper.expectRequest(requests[0], example.method, base + example.path, example.query || {}, example.body)
			expect(requests[0].query.api_key).to.equal(apiKey)
			expect(env).to.deep.equal(original)
		})
	})

	const optional = [
		{ file: "list", path: "" },
		{ file: "list-paginated", path: "/paginate" },
		{ file: "get-track", path: `/${vehicleId}/track` },
	]
	optional.forEach((example) => {
		it(`${example.file} leaves absent query options to the API defaults`, async () => {
			await require(`../examples/Vehicles/${example.file}`)(environment)
			expect(requests).to.have.length(1)
			helper.expectRequest(requests[0], "GET", base + example.path, {})
		})
	})

	const invalid = [
		{ file: "list", name: "missing API key", values: { ROUTE4ME_API_KEY: undefined } },
		{ file: "get", name: "missing vehicle ID", values: { ROUTE4ME_VEHICLE_ID: undefined } },
		{ file: "delete", name: "a vehicle ID containing a path", values: { ROUTE4ME_VEHICLE_ID: "../vehicle" } },
		{ file: "job-result", name: "missing job ID", values: { ROUTE4ME_JOB_ID: undefined } },
		{ file: "job-status", name: "a job ID containing a query", values: { ROUTE4ME_JOB_ID: "job?next=1" } },
		{ file: "get-profile-by-license", name: "missing license plate", values: { ROUTE4ME_LICENSE_PLATE: undefined } },
		{ file: "create", name: "missing payload" },
		{ file: "update", name: "malformed JSON", values: { ROUTE4ME_PAYLOAD_JSON: "{" } },
		{ file: "search", name: "an array payload", values: { ROUTE4ME_PAYLOAD_JSON: "[]" } },
		{ file: "execute", name: "a null payload", values: { ROUTE4ME_PAYLOAD_JSON: "null" } },
		{ file: "assign", name: "a scalar payload", values: { ROUTE4ME_PAYLOAD_JSON: "false" } },
		{ file: "sync-pending", name: "missing synchronization data" },
		{ file: "list-paginated", name: "array query options", values: { ROUTE4ME_OPTIONS_JSON: "[]" } },
		{ file: "get-track", name: "null query options", values: { ROUTE4ME_OPTIONS_JSON: "null" } },
		{ file: "bulk-activate", name: "missing explicit IDs", values: { ROUTE4ME_VEHICLE_IDS_JSON: undefined } },
		{ file: "bulk-deactivate", name: "an empty ID array", values: { ROUTE4ME_VEHICLE_IDS_JSON: "[]" } },
		{ file: "bulk-delete", name: "a scalar ID", values: { ROUTE4ME_VEHICLE_IDS_JSON: '"vehicle-123"' } },
		{ file: "bulk-restore", name: "numeric IDs", values: { ROUTE4ME_VEHICLE_IDS_JSON: "[123]" } },
		{ file: "bulk-delete", name: "an ID containing a separator", values: { ROUTE4ME_VEHICLE_IDS_JSON: '["vehicle/123"]' } },
		{ file: "bulk-update", name: "an empty update array", values: { ROUTE4ME_VEHICLES_JSON: "[]" } },
		{ file: "bulk-update", name: "an object instead of an array", values: { ROUTE4ME_VEHICLES_JSON: "{}" } },
		{ file: "bulk-update", name: "an update without a vehicle ID", values: { ROUTE4ME_VEHICLES_JSON: '[{"vehicle_alias":"Van"}]' } },
	]
	invalid.forEach((example) => {
		it(`rejects ${example.name} before a request`, async () => {
			let error
			try {
				await require(`../examples/Vehicles/${example.file}`)(Object.freeze(Object.assign({}, environment, example.values)))
			} catch (err) {
				error = err
			}
			expect(error).to.be.an.instanceof(Error)
			expect(requests).to.have.length(0)
		})
	})

	it("returns an accepted bulk response without starting a follow-up job request", async () => {
		status = 202
		response = { status: "accepted" }
		const result = await require("../examples/Vehicles/bulk-update")(environment)
		expect(result).to.deep.equal(response)
		expect(requests).to.have.length(1)
		helper.expectRequest(requests[0], "POST", base + "/bulk/update", {}, { vehicles: updates })
	})

	it("propagates an unfinished job response without retrying", async () => {
		status = 409
		response = { message: "Job is processing" }
		let error
		try {
			await require("../examples/Vehicles/job-result")(environment)
		} catch (err) {
			error = err
		}
		expect(error.name).to.equal("Route4MeApiError")
		expect(requests).to.have.length(1)
		helper.expectRequest(requests[0], "GET", base + "/job-tracker/result/job-123", {})
	})
})
