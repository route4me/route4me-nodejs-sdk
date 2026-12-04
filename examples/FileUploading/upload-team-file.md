# Upload a team file

`FileUploading.uploadTeamFile(file, options?, callback?)` uploads a file to
V5 team storage. It sends `POST /api/v5.0/team/files` on `baseUrl5`
(default `https://wh.route4me.com/modules`), with the API key in the bearer
header and no `api_key` query parameter.

The multipart body contains a binary `upload_file` part and optional `tags`
text. Tags are sent unchanged: an empty string sends an empty part, while
omitted or null tags send no part. The file may be a Node file path, Buffer,
readable stream, or a browser File/Blob supported by SuperAgent. File bytes
are never converted to text. Empty buffers are allowed.

Use `options.fileName` to supply a filename for buffers or streams, or to
override an existing name. Otherwise paths, named files and file streams keep
their transport-inferred name; unnamed data uses `attachment`. An explicit
filename must be a nonempty string without control characters or double quotes.
Caller buffers and options are not modified.

The published upload response is a JSON string. Historical cURL examples also
show a metadata object with fields such as `id`, `name`, `is_finished` and
`is_failed`. The method preserves the complete decoded JSON value without
coercing either shape, polling for completion or interpreting processing flags.
HTTP and transport failures use the SDK's existing error behavior.

Default clients use callbacks:

```javascript
client.FileUploading.uploadTeamFile(file, { fileName: "contacts.csv", tags: "delivery" }, (err, result) => {
  if (err) return console.error("Team file upload failed.")
  // Inspect the returned string or metadata object as appropriate for your account.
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

Contracts: [published team-files OpenAPI](https://github.com/route4me/route4me-json-schemas/blob/af8c169776ecf14fd9d565ba0ea411dcdae358a3/API5/team-files.json),
[Java upload implementation](https://github.com/route4me/route4me-java-sdk/blob/f9fb874d9f1a5a68a88d8de3beed00491bef57d0/src/main/java/com/route4me/sdk/services/teamfiles/TeamFilesManager.java)
and [cURL example](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/API_5/Windows/UploadFIles/upload_excel_file.bat).
