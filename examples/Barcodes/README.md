# Route destination barcodes

Set `ROUTE4ME_API_KEY` in your environment, then run from the repository root:

```text
node examples/Barcodes/get-barcodes.js ROUTE_ID DESTINATION_ID LIMIT [CURSOR]
node examples/Barcodes/save-barcodes.js ROUTE_ID DESTINATION_ID BARCODES_JSON
```

Supply your route ID and a positive safe integer destination ID. The read command
also requires a positive safe integer limit. It reads one page, passing `null` for
the first cursor. For a later page, supply the returned cursor as opaque text. Its
value is passed unchanged. Quote it when needed.

The save command **changes barcode data on the selected destination**.
`BARCODES_JSON` is a JSON array of barcode objects containing your scan data. The
SDK documents `barcode`, `lat`, `lng`, `timestamp_date`, `timestamp_utc`,
`scanned_at` and `scan_type`. Quote the JSON according to your shell. All supplied
fields and values are preserved.

Both commands wait for completion and print the full JSON response, including any
pagination fields. Failures set a nonzero exit status. Each file also exports an
async operation accepting `(client, arguments)` for a promise-enabled SDK client.
