"use strict"

const errors = require("../errors")

function uploadRequest(manager, timeout = 120000, options, callback) {
	if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 2147483647) {
		return manager._makeError(new errors.Route4MeValidationError("Invalid upload timeout", timeout), callback)
	}
	return manager._makeRequest(Object.assign({}, options, {
		timeouts: { response: timeout, deadline: timeout },
	}), callback)
}

/**
 * Upload CSV/XLS files, preview them, and start geocoding an uploaded file.
 *
 * @category FileUploading
 */
class FileUploading {
	/**
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Upload a file using the API's `strFilename` multipart field.
	 *
	 * @param {string|Buffer|Blob|ReadableStream} file - File path, buffer, browser file or stream
	 * @param {object} [options] - Upload options
	 * @param {number} [options.timeout] - Upload deadline in milliseconds (default 120000)
	 * @param {string} [options.fileName] - Filename for buffers or an override for a named file
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON response
	 */
	uploadFile(file, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if (!file) {
			return this.r._makeError(new errors.Route4MeValidationError("file is required", file), cb)
		}

		const name = opt.fileName || ("string" === typeof file ? file : file.name || file.path)
		if ("string" !== typeof name || !/\.(csv|xlsx?)$/i.test(name)) {
			return this.r._makeError(new errors.Route4MeValidationError("Supply fileName ending in .csv, .xls or .xlsx", name), cb)
		}
		return uploadRequest(this.r, opt.timeout, {
			method: "POST",
			path: "/actions/upload/upload.php",
			qs: { format: "json" },
			attachments: [{
				name: "strFilename",
				file,
				filename: opt.fileName || undefined,
			}],
			validationContext: null,
		}, cb)
	}

	/**
	 * Preview a previously uploaded CSV/XLS file using GET.
	 *
	 * @param {string} uploadId - Upload identifier returned by the upload API
	 * @param {object} [options] - Request options
	 * @param {number} [options.timeout] - Deadline in milliseconds (default 120000)
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON preview
	 */
	getFilePreview(uploadId, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if ("string" !== typeof uploadId || !uploadId.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("uploadId is required", uploadId), cb)
		}
		return uploadRequest(this.r, opt.timeout, {
			method: "GET",
			path: "/actions/upload/csv-xls-preview.php",
			qs: { strUploadID: uploadId, format: "json" },
			omitBody: true,
			validationContext: (data, ctx, res) => data && false === data.status ?
				new errors.Route4MeApiError("File preview failed", res) : data,
		}, cb)
	}

	/**
	 * Start geocoding a previously uploaded CSV/XLS file.
	 * Upload the file with uploadFile first; the API selects it by uploadId.
	 *
	 * @param {string} uploadId - Upload identifier returned by the upload API
	 * @param {object} [options] - Request options
	 * @param {number} [options.timeout] - Deadline in milliseconds (default 120000)
	 * @param {object} [options.arrValidCSVColumns] - Replacement mapping based on the upload default_map
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON response
	 */
	uploadFileGeocode(uploadId, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if ("string" !== typeof uploadId || !uploadId.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("uploadId is required", uploadId), cb)
		}
		return uploadRequest(this.r, opt.timeout, {
			method: "POST",
			path: "/actions/upload/csv-xls-geocode.php",
			qs: { strUploadID: uploadId },
			body: opt.arrValidCSVColumns ? { arrValidCSVColumns: opt.arrValidCSVColumns } : {},
			validationContext: null,
		}, cb)
	}
}

module.exports = FileUploading
