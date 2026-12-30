# Upload a team file

`FileUploading.uploadTeamFile(file, options?, callback?)` uploads a file to
V5 team storage. It sends `POST /api/v5.0/files` on `baseUrl5`
(default `https://wh.route4me.com/modules`), with the API key in the bearer
header and no `api_key` query parameter.

The multipart body contains a binary `upload_file` part and optional `tags`
text (a comma-separated list). Tags are sent unchanged: an empty string sends an empty part, while
omitted or null tags send no part. The file may be a Node file path, Buffer,
readable stream, or a browser File/Blob supported by SuperAgent. File bytes
are never converted to text. Empty buffers are allowed.

Use `options.fileName` to supply a filename for buffers or streams, or to
override an existing name. Otherwise paths, named files and file streams keep
their transport-inferred name; unnamed data uses `attachment`. An explicit
filename must be a nonempty string without control characters or double quotes.
Caller buffers and options are not modified.

The response is a metadata object with fields including `id`, `name`,
`download_url`, `is_finished`, `is_failed` and `tags`. The SDK returns it
without polling. Set `options.timeout` in milliseconds (default 120000).
In Node, use a path, Buffer or readable stream. Blob input is browser-only.
HTTP and transport failures use the SDK's existing error behavior.

Default clients use callbacks:

```javascript
client.FileUploading.uploadTeamFile(file, { fileName: "contacts.csv", tags: "delivery" }, (err, result) => {
  if (err) return console.error("Team file upload failed.")
  // Inspect result.id and the processing flags.
})
```

Promise clients use `await client.FileUploading.uploadTeamFile(file, options)`.
The [example](upload-team-file.js) can be imported without sending anything.
To explicitly upload a local file, set `ROUTE4ME_API_KEY` and run:

```text
node examples/FileUploading/upload-team-file.js <file-path> <optional-tags-text>
```

This command uploads account data. It reports completion without printing the
response, file contents, request URL or credentials. The existing V4
`uploadFile` method continues to use its `strFilename` field and upload endpoint.

