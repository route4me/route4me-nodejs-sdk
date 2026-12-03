"use strict"

const errors = require("../errors")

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
	 * @param {string} [options.fileName] - Filename for buffers or an override for a named file
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON response
	 */
	uploadFile(file, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if (!file) {
			return this.r._makeError(new errors.Route4MeValidationError("file is required", file), cb)
		}

		const hasFileName = "string" === typeof file || file.name || file.path
		return this.r._makeRequest({
			method: "POST",
			path: "/actions/upload/upload.php",
			qs: { format: "json" },
			attachments: [{
				name: "strFilename",
				file,
				filename: opt.fileName || (hasFileName ? undefined : "attachment"),
			}],
			validationContext: null,
		}, cb)
	}

	/**
	 * Preview a previously uploaded CSV/XLS file using GET.
	 *
	 * @param {string} uploadId - Upload identifier returned by the upload API
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON preview
	 */
	getFilePreview(uploadId, callback) {
		if ("string" !== typeof uploadId || !uploadId.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("uploadId is required", uploadId), callback)
		}
		return this.r._makeRequest({
			method: "GET",
			path: "/actions/upload/csv-xls-preview.php",
			qs: { strUploadID: uploadId, format: "json" },
			validationContext: null,
		}, callback)
	}

	/**
	 * Start geocoding a previously uploaded CSV/XLS file.
	 * Upload the file with uploadFile first; the API selects it by uploadId.
	 *
	 * @param {string} uploadId - Upload identifier returned by the upload API
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON response
	 */
	uploadFileGeocode(uploadId, callback) {
		if ("string" !== typeof uploadId || !uploadId.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("uploadId is required", uploadId), callback)
		}
		return this.r._makeRequest({
			method: "POST",
			path: "/actions/upload/csv-xls-geocode.php",
			qs: { strUploadID: uploadId },
			validationContext: null,
		}, callback)
	}
}

module.exports = FileUploading
