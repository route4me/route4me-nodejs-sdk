"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const sinon = require("sinon")
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const uploadId = "b2130b5fc36ae1109ef63b6db73781f6"

describe(helper.toSuiteName(__filename), () => {
	describe("JSON operations", () => {
		let req
		let client
		const response = { status: true, rows: [{ address: "Test address" }] }

		beforeEach(() => {
			req = null
			client = new route4me.Route4Me(testApiKey, { promise: true })
			saMock.clearRoutes()
			saMock.get("*", (r) => { req = r; return { body: response } })
			saMock.post("*", (r) => { req = r; return { body: response } })
		})

		afterEach(() => saMock.clearRoutes())

		it("previews an uploaded file with a GET query and returns the response", () =>
			client.FileUploading.getFilePreview(uploadId).then((result) => {
				expect(result).to.deep.equal(response)
				helper.expectRequest(req, "GET", client.baseUrl() + "/actions/upload/csv-xls-preview.php",
					{ strUploadID: uploadId, format: "json" }, {})
			}))

		it("skips send for previews even though the mock initializes its body to {}", async () => {
			const send = sinon.spy(request.Request.prototype, "send")
			try {
				await client.FileUploading.getFilePreview(uploadId)
				expect(send.called).to.equal(false)
			} finally {
				send.restore()
			}
		})

		it("starts geocoding a previously uploaded file without uploading it again", () =>
			client.FileUploading.uploadFileGeocode(uploadId).then((result) => {
				expect(result).to.deep.equal(response)
				helper.expectRequest(req, "POST", client.baseUrl() + "/actions/upload/csv-xls-geocode.php",
					{ strUploadID: uploadId }, {})
			}))

		it("posts the replacement mapping without timeout settings", async () => {
			const arrValidCSVColumns = { address: { valid_headers: ["My column"] } }
			await client.FileUploading.uploadFileGeocode(uploadId, { arrValidCSVColumns, timeout: 90000 })
			expect(req.body).to.deep.equal({ arrValidCSVColumns })
		})

		it("rejects a failed preview even on HTTP 200", () => {
			saMock.clearRoutes()
			saMock.get("*", r => ({ body: { status: false }, request: { url: r.url }, statusCode: 200 }))
			return client.FileUploading.getFilePreview(uploadId).then(() => {
				throw new Error("Expected preview failure")
			}, err => expect(err).to.be.instanceOf(route4me.Route4MeApiError))
		})

		it("uploads JSON addresses in the documented rows envelope without changing input", () => {
			const address = Object.freeze({ address: "Test address", lat: 0, lng: 0 })
			const addresses = Object.freeze([address])
			return client.Geocoding.uploadAddresses(addresses).then((result) => {
				expect(result).to.deep.equal(response)
				helper.expectRequest(req, "POST", client.baseUrl() + "/actions/upload/json-geocode.php",
					null, { rows: [address] })
				expect(addresses).to.deep.equal([address])
			})
		})

		it("supports callbacks for preview and geocoding", (done) => {
			const callbackClient = new route4me.Route4Me(testApiKey)
			callbackClient.FileUploading.getFilePreview(uploadId, (previewError, preview) => {
				expect(previewError).is.null
				expect(preview).to.deep.equal(response)
				callbackClient.FileUploading.uploadFileGeocode(uploadId, (geocodeError, result) => {
					expect(geocodeError).is.null
					expect(result).to.deep.equal(response)
					done()
				})
			})
		})

		const invalidCalls = [
			client => client.FileUploading.uploadFile(null),
			client => client.FileUploading.getFilePreview(" "),
			client => client.FileUploading.uploadFileGeocode(undefined),
			client => client.Geocoding.uploadAddresses({ rows: [] }),
			client => client.Geocoding.uploadAddresses([], { timeout: 0 }),
		]
		invalidCalls.forEach((invoke, index) => {
			it(`rejects missing or invalid required input without a request (${index})`, () =>
				invoke(client).then(() => {
					throw new Error("Expected validation to reject")
				}, (err) => {
					expect(err).to.be.instanceOf(route4me.Route4MeValidationError)
					expect(req).is.null
				}))
		})
	})

	describe("upload transport", () => {
		let endStub
		let sentRequest

		beforeEach(() => {
			saMock.clearRoutes()
			// Exercise the real multipart encoder but stop before any HTTP call.
			endStub = sinon.stub(request.Request.prototype, "end").callsFake(function finish(callback) {
				sentRequest = this
				callback(null, { body: { status: true } })
				return this
			})
		})

		afterEach(() => endStub.restore())

		it("sets both JSON upload limits without changing the request body", async () => {
			const client = new route4me.Route4Me(testApiKey, { promise: true })
			for (const timeout of [undefined, 90000]) {
				await client.Geocoding.uploadAddresses([], { timeout })
				expect(sentRequest._responseTimeout).to.equal(timeout || 120000)
				expect(sentRequest._timeout).to.equal(timeout || 120000)
				expect(sentRequest._data).to.deep.equal({ rows: [] })
			}
		})

		it("sends exact binary contents and the supplied filename as strFilename", () => {
			const client = new route4me.Route4Me(testApiKey, { promise: true })
			const file = Buffer.from([0, 1, 2, 127, 128, 255])
			const options = Object.freeze({ fileName: "stops.csv", timeout: 90000 })
			return client.FileUploading.uploadFile(file, options).then((result) => {
				expect(result).to.deep.equal({ status: true })
				expect(sentRequest._timeout).to.equal(90000)
				expect(sentRequest.method).to.equal("POST")
				expect(sentRequest.url).to.equal(client.baseUrl() + "/actions/upload/upload.php")
				expect(sentRequest.qs).to.include({ format: "json", api_key: testApiKey })
				const multipart = sentRequest._formData.getBuffer()
				expect(multipart.toString("utf8")).to.contain('name="strFilename"; filename="stops.csv"')
				expect(multipart.includes(file)).is.true
				expect(endStub.calledOnce).is.true
				expect(options).to.deep.equal({ fileName: "stops.csv", timeout: 90000 })
			})
		})

		it("requires a filename for buffers before sending", (done) => {
			const client = new route4me.Route4Me(testApiKey)
			client.FileUploading.uploadFile(Buffer.from("address\nTest address"), (err, result) => {
				expect(err.message).to.contain("fileName")
				expect(result).to.be.undefined
				expect(endStub.called).is.false
				done()
			})
		})
	})
})
