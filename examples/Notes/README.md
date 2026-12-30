# Add a route note

This command creates a note on the route destination you specify. An optional
file path uploads that file with the same note. Set `ROUTE4ME_API_KEY` in your
environment, then run from the repository root:

```text
node examples/Notes/add-route-notes.js ROUTE_ID DESTINATION_ID "NOTE TEXT" DEVICE_TYPE LATITUDE LONGITUDE [FILE_PATH]
```

Supply your route and destination IDs, device type and actual device coordinates.
Quote note text and paths containing spaces. Latitude must be between -90 and 90,
and longitude between -180 and 180. The destination ID must be a positive safe
integer. The command uses the historical example's activity type, `web`.

Omit `FILE_PATH` for a text-only note. When supplied, the path is passed to
`Notes.create` as `file`. The SDK sends the text and file together and retains the
file's name. For unnamed buffers or blobs, pass `fileName` to `Notes.create`.
Supported extensions include csv, xls, xlsx, xlsb, jpg, jpeg, png, bmp, gif,
ppt, doc, docx, pdf, mov, mp3, mp4, m4v, m4a, wav and avi.
Uploads allow 60 seconds for the first response and 120 seconds overall.

The command waits for completion and prints the full response body as JSON.
Failures set a nonzero exit status and print a generic message without request
details. Importing the module sends no request: it exports
`addRouteNote(client, arguments)` for a client constructed with `{ promise: true }`.
That function resolves to the full response and preserves SDK rejections.
