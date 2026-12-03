"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const { Route4Me } = require("../../dist")

describe("Order search UTC calendar dates", () => {
	const key = "example-key"
	const cases = [
		{
			name: "positive offsets cross to the previous UTC day",
			added: "2024-03-01T00:30:00+14:00", addedDay: "2024-02-29",
			scheduled: "2025-01-01T00:15:00+09:00", scheduledDay: "2024-12-31",
		},
		{
			name: "negative offsets cross to the next UTC day",
			added: "2024-12-31T23:30:00-05:00", addedDay: "2025-01-01",
			scheduled: "2024-02-29T23:30:00-08:00", scheduledDay: "2024-03-01",
		},
		{
			name: "explicit offsets on daylight saving transition dates",
			added: "2024-03-10T23:30:00-04:00", addedDay: "2024-03-11",
			scheduled: "2024-11-03T23:30:00-05:00", scheduledDay: "2024-11-04",
		},
		{
			name: "UTC midnight keeps the selected calendar date",
			added: "2024-03-10T00:00:00Z", addedDay: "2024-03-10",
			scheduled: "2024-11-03T00:00:00Z", scheduledDay: "2024-11-03",
		},
	]
	const response = { results: [{ order_id: 1 }], total: 1 }
	let calls

	before(() => {
		// The dedicated hosted runs must actually use their requested host timezone.
		const offsets = { "Pacific/Honolulu": 600, "Pacific/Kiritimati": -840 }
		if (Object.prototype.hasOwnProperty.call(offsets, process.env.TZ)) {
			assert.strictEqual(new Date("2024-01-01T12:00:00Z").getTimezoneOffset(), offsets[process.env.TZ])
		}
	})
	beforeEach(() => {
		calls = []
		mock.get("*", req => {
			calls.push(req)
			return { body: response }
		})
	})
	afterEach(() => mock.clearRoutes())

	function expectQuery(dates, options = {}) {
		assert.strictEqual(calls.length, 1)
		assert.strictEqual(calls[0].url, "https://api.route4me.com/api.v4/order.php")
		assert.deepStrictEqual(calls[0].query, Object.assign({ api_key: key, redirect: "0" }, dates, options))
		assert.strictEqual(calls[0].body, null)
	}

	const modes = [false, true]
	modes.forEach(promise => {
		cases.forEach(testCase => {
			it(testCase.name + " in " + (promise ? "promise" : "callback") + " mode", done => {
				const criteria = Object.freeze({
					byAddDate: Object.freeze(new Date(testCase.added)),
					byScheduledDate: Object.freeze(new Date(testCase.scheduled)),
				})
				const times = [criteria.byAddDate.getTime(), criteria.byScheduledDate.getTime()]
				const options = Object.freeze({ limit: 25, offset: 0 })
				const check = result => {
					assert.deepStrictEqual(result, response.results)
					expectQuery({ day_added_YYMMDD: testCase.addedDay, scheduled_for_YYMMDD: testCase.scheduledDay },
						{ limit: "25", offset: "0" })
					assert.deepStrictEqual([criteria.byAddDate.getTime(), criteria.byScheduledDate.getTime()], times)
					assert.deepStrictEqual(Object.keys(criteria), ["byAddDate", "byScheduledDate"])
					assert.deepStrictEqual(options, { limit: 25, offset: 0 })
				}
				const orders = new Route4Me(key, { promise }).Orders
				if (promise) {
					orders.search(criteria, options).then(result => { check(result); done() }).catch(done)
				} else {
					orders.search(criteria, options, (err, result) => {
						if (err) return done(err)
						try { check(result); done() } catch (failure) { done(failure) }
					})
				}
			})
		})
	})

	it("sends only the added-date filter when called without pagination", done => {
		new Route4Me(key).Orders.search({ byAddDate: new Date(Date.UTC(2024, 2, 10)) }, err => {
			if (err) return done(err)
			try {
				expectQuery({ day_added_YYMMDD: "2024-03-10" })
				done()
			} catch (failure) { done(failure) }
		})
	})

	it("sends only the scheduled-date filter in promise mode", async () => {
		await new Route4Me(key, { promise: true }).Orders.search({ byScheduledDate: new Date(Date.UTC(2024, 2, 11)) })
		expectQuery({ scheduled_for_YYMMDD: "2024-03-11" })
	})
})
