"use strict"

const request = require("superagent")
const saMock  = require("superagent-mocker")(request)
const sinon   = require("sinon")

const helper  = require("./../helper")

const route4me = require("./../../dist")

const testApiKey = "11111111111111111111111111111111"


describe(helper.toSuiteName(__filename), () => {
	describe("SDK methods", () => {
		const route4meClient = new route4me.Route4Me(testApiKey)
		const resource = route4meClient.Notes
		let req

		beforeEach(() => {
			req = null
			// TODO : mock in helper
			saMock.get("*", (r) =>  { req = r; req.method = "GET";    return { body: {} } })
			saMock.post("*", (r) => { req = r; req.method = "POST";   return { body: {} } })
			saMock.put("*", (r) =>  { req = r; req.method = "PUT";    return { body: {} } })
		})

		afterEach(() => {
			saMock.clearRoutes()
		})

		describe("create", () => {
			beforeEach(() => {
				saMock.post("*", (r) =>  { req = r; req.method = "POST"; return { "body": { "status": true } } })
			})
			afterEach(() => {
				saMock.clearRoutes()
			})

			const testCases = [
				{ msg: "with string-note",
					data: {
						addressId: 167899269,
						routeId: "241466F15515D67D3F951E2DA38DE76D",
						deviceLatitude: 55.6884868,
						deviceLongitude: 12.5366426,
						deviceType: "android_phone",
						note: "Just a test note",
						type: "web",
					},
					expBody: {
						strNoteContents: "Just a test note"
					} },
			]

			testCases.forEach((tc) => {
				it(`${tc.msg} should call route4me`, (done) => {
					resource.create(tc.data, (err, res) => {
						expect(err).is.not.exist
						expect(res).is.exist
						helper.expectRequest(req,
							"POST",
							route4meClient.baseUrl() + "/actions/addRouteNotes.php",
							{
								"address_id": "167899269",
								"route_id": "241466F15515D67D3F951E2DA38DE76D",
								"dev_lat": "55.6884868",
								"dev_lng": "12.5366426",
								"device_type": "android_phone",
								"strUpdateType": "web"
							},
							tc.expBody,
							"multipart/form-data"
						)
						done()
					})
				})
			})
		})
	})

	describe("multipart attachment serialization", () => {
		let endStub
		let sentRequest

		beforeEach(() => {
			// No mock routes: exercise SuperAgent's real multipart encoder, stopping
			// at end() before it can create an HTTP request.
			saMock.clearRoutes()
			sentRequest = null
			endStub = sinon.stub(request.Request.prototype, "end").callsFake(function finish(callback) {
				sentRequest = this
				callback(null, { body: { status: true } })
				return this
			})
		})

		afterEach(() => {
			endStub.restore()
		})

		it("rejects unnamed buffers before sending the note", (done) => {
			const client = new route4me.Route4Me(testApiKey)
			client.Notes.create({ file: Buffer.from("data"), note: "Receipt" }, (err) => {
				expect(err.message).to.contain("fileName")
				expect(endStub.called).is.false
				done()
			})
		})

		it("sends text and file bytes together without changing caller input", (done) => {
			const file = Buffer.from([0, 1, 2, 127, 128, 255])
			const data = Object.freeze({
				routeId: "241466F15515D67D3F951E2DA38DE76D",
				addressId: 167899269,
				note: "Delivery receipt",
				fileName: "receipt.pdf",
				file,
				type: "ANY_FILE",
			})
			const client = new route4me.Route4Me(testApiKey)

			client.Notes.create(data, (err, result) => {
				expect(err).is.null
				expect(result).to.deep.equal({ status: true })
				const multipart = sentRequest._formData.getBuffer()
				const text = multipart.toString("utf8")
				expect(text).to.contain('name="strNoteContents"\r\n\r\nDelivery receipt\r\n')
				expect(text).to.contain('name="strFilename"; filename="receipt.pdf"')
				expect(sentRequest._responseTimeout).to.equal(60000)
				expect(sentRequest._timeout).to.equal(120000)
				expect(multipart.includes(file)).is.true
				expect(sentRequest.qs).to.include({
					route_id: data.routeId,
					address_id: data.addressId,
					strUpdateType: "ANY_FILE",
				})
				expect(data.file).to.equal(file)
				done()
			})
			expect(endStub.calledOnce).is.true
		})

		it("sends file-only notes with a supplied filename and supports promises", () => {
			const file = Buffer.from("receipt contents")
			const client = new route4me.Route4Me(testApiKey, { promise: true })

			return client.Notes.create({
				routeId: "241466F15515D67D3F951E2DA38DE76D",
				addressId: 167899269,
				file,
				fileName: "receipt.csv",
			}).then((result) => {
				expect(result).to.deep.equal({ status: true })
				const text = sentRequest._formData.getBuffer().toString("utf8")
				expect(text).to.contain('name="strFilename"; filename="receipt.csv"')
				expect(text).to.contain("receipt contents")
				expect(text).not.to.contain('name="strNoteContents"')
				expect(sentRequest.qs).to.include({ strUpdateType: "dropoff" })
				expect(endStub.calledOnce).is.true
			})
		})
	})
})
