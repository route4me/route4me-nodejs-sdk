"use strict"

const assert = require("assert")
const https = require("https")
const { Writable, PassThrough, Readable } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("FileUploading.uploadTeamFile", () => {
	const key = "1".repeat(32)
	const bytes = Buffer.from([0, 1, 13, 10, 127, 128, 255, 0, 65])
	let sent
	let response
	let status
	let failure
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = { id: "team-file-id", name: "contacts.bin", download_url: "https://example.invalid/file", is_finished: false, is_failed: false, tags: [] }
		status = 200
		failure = null
		transport = sinon.stub(https, "request").callsFake(options => {
			const chunks = []
			const headers = {}
			const req = new Writable({ autoDestroy: false,
				write(chunk, encoding, done) { chunks.push(Buffer.from(chunk)); done() } })
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req.destroy()
			req.on("finish", () => {
				sent = { method: options.method, url: new URL(options.path, "https://" + options.host),
					headers, body: Buffer.concat(chunks) }
				process.nextTick(() => {
					if (failure) return req.emit("error", failure)
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status < 400 ? "OK" : "Error"
					res.headers = { "content-type": "application/json" }
					res.req = req
					req.emit("response", res)
					res.end(JSON.stringify(response))
				})
			})
			return req
		})
	})
	afterEach(() => transport.restore())

	function part(name) {
		const boundary = sent.headers["content-type"].split("boundary=")[1]
		const marker = sent.body.indexOf(Buffer.from(`name="${name}"`))
		assert.ok(marker >= 0, `Missing multipart field ${name}`)
		const start = sent.body.indexOf(Buffer.from("\r\n\r\n"), marker) + 4
		const end = sent.body.indexOf(Buffer.from("\r\n--" + boundary), start)
		assert.ok(end >= start)
		return sent.body.slice(start, end)
	}

	function upload(client, file, options, promise) {
		if (promise) return client.FileUploading.uploadTeamFile(file, options)
		return new Promise((resolve, reject) => {
			const cb = (err, result) => err ? reject(err) : resolve(result)
			if (undefined === options) client.FileUploading.uploadTeamFile(file, cb)
			else client.FileUploading.uploadTeamFile(file, options, cb)
		})
	}

	for (const promise of [false, true]) {
		const mode = promise ? "promise" : "callback"
		it(`preserves exact bytes, filename and tags with bearer-only authentication in ${mode} mode`, async () => {
			const tags = 'delivery, São Paulo & "priority"'
			const options = Object.freeze({ fileName: "contacts.bin", tags })
			const before = Buffer.from(bytes)
			assert.deepStrictEqual(await upload(sdk(key, { promise }), bytes, options, promise), response)
			assert.strictEqual(sent.method, "POST")
			assert.strictEqual(sent.url.href, "https://wh.route4me.com/modules/api/v5.0/files")
			assert.strictEqual(sent.headers.authorization, "Bearer " + key)
			assert.ok(/^multipart\/form-data; boundary=/.test(sent.headers["content-type"]))
			assert.ok(sent.body.includes(Buffer.from('name="upload_file"; filename="contacts.bin"')))
			assert.deepStrictEqual(part("upload_file"), bytes)
			assert.strictEqual(part("tags").toString("utf8"), tags)
			assert.deepStrictEqual(bytes, before)
			assert.deepStrictEqual(options, { fileName: "contacts.bin", tags })
			assert.strictEqual(transport.callCount, 1)
		})

		it(`accepts an empty file without options and preserves metadata responses in ${mode} mode`, async () => {
			response = { id: "file-id", name: "attachment", is_finished: false, is_failed: false, tags: [] }
			const client = sdk(key, { promise, baseUrl5: "https://example.invalid/custom" })
			assert.deepStrictEqual(await upload(client, Buffer.alloc(0), undefined, promise), response)
			assert.strictEqual(sent.url.href, "https://example.invalid/custom/api/v5.0/files")
			assert.ok(sent.body.includes(Buffer.from('name="upload_file"; filename="attachment"')))
			assert.deepStrictEqual(part("upload_file"), Buffer.alloc(0))
			assert.ok(!sent.body.includes(Buffer.from('name="tags"')))
		})

		it(`sends an explicit empty tags string as its own part in ${mode} mode`, async () => {
			await upload(sdk(key, { promise }), bytes, { tags: "" }, promise)
			assert.deepStrictEqual(part("tags"), Buffer.alloc(0))
		})

		it(`streams bytes without text conversion and omits null tags in ${mode} mode`, async () => {
			const stream = Readable.from([bytes.slice(0, 3), bytes.slice(3)])
			await upload(sdk(key, { promise }), stream, { fileName: "stream.bin", tags: null }, promise)
			assert.deepStrictEqual(part("upload_file"), bytes)
			assert.ok(!sent.body.includes(Buffer.from('name="tags"')))
		})

		it(`rejects invalid file and metadata input before transport in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			for (const file of [undefined, null, false, 1, "", " ", [], {}]) {
				await assert.rejects(upload(client, file, undefined, promise), sdk.Route4MeValidationError)
			}
			if (typeof Blob !== "undefined") {
				await assert.rejects(upload(client, new Blob([bytes]), undefined, promise), sdk.Route4MeValidationError)
			}
			for (const options of [{ timeout: 0 }, false, [], "tags", { tags: [] }, { tags: 1 }, { fileName: null },
				{ fileName: "" }, { fileName: "bad\r\nname" }, { fileName: 'bad"name' }]) {
				await assert.rejects(upload(client, bytes, options, promise), sdk.Route4MeValidationError)
			}
			assert.strictEqual(transport.callCount, 0)
		})

		for (const code of [400, 503]) {
			it(`propagates HTTP ${code} without retrying in ${mode} mode`, async () => {
				status = code
				response = { message: "Synthetic upload failure" }
				await assert.rejects(upload(sdk(key, { promise }), bytes, undefined, promise), error => {
					assert.ok(error instanceof sdk.Route4MeApiError)
					assert.strictEqual(error.statusCode, code)
					assert.ok(error.innerError instanceof Error)
					return true
				})
				assert.strictEqual(transport.callCount, 1)
			})
		}

		it(`preserves transport errors in ${mode} mode`, async () => {
			failure = Object.assign(new Error("Synthetic connection failure"), { code: "ECONNRESET" })
			await assert.rejects(upload(sdk(key, { promise }), bytes, undefined, promise), error => {
				assert.ok(error instanceof sdk.Route4MeApiError)
				assert.strictEqual(error.innerError, failure)
				return true
			})
			assert.strictEqual(transport.callCount, 1)
		})
	}

	it("preserves the V4 file upload field, query authentication and response", async () => {
		response = { status: true, upload_id: "upload-id" }
		const result = await sdk(key, { promise: true }).FileUploading.uploadFile(bytes, { fileName: "legacy.csv" })
		assert.deepStrictEqual(result, response)
		assert.strictEqual(sent.url.pathname, "/actions/upload/upload.php")
		assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { format: "json", api_key: key })
		assert.strictEqual(sent.headers.authorization, undefined)
		assert.deepStrictEqual(part("strFilename"), bytes)
	})

	it("imports the example without uploading and forwards explicit caller input", async () => {
		const examplePath = require.resolve("../examples/FileUploading/upload-team-file")
		delete require.cache[examplePath]
		const example = require(examplePath)
		assert.strictEqual(transport.callCount, 0)
		const options = Object.freeze({ fileName: "example.bin", tags: "sample" })
		assert.deepStrictEqual(await example(sdk(key, { promise: true }), bytes, options), response)
		assert.deepStrictEqual(part("upload_file"), bytes)
		assert.strictEqual(part("tags").toString("utf8"), "sample")
	})
})
