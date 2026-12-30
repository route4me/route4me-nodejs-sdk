# Export tracking history

`Tracking.exportHistory(options, callback)` sends `GET /modules/api/v5.0/tracking-history/export` with query filters and bearer authentication. It supports callbacks and the client's promise mode. This exports recorded member or route positions; `Routes.exportV5` exports route details through a separate endpoint.

The [public tracking specification](https://github.com/route4me/route4me-json-schemas/blob/e050bf4101aa27336a69f1fcf2c259b69ece9d36/API5/tracking-history.json#L20) defines this operation as GET and its successful response as a binary file. Supported filters include `member_id`, `route_id`, `columns` (CSV only), `format` (`csv`, `json`, or `xml`), `time_period`, `start_date`, `end_date`, `last_position`, `show_cd`, `show_mmd`, `download`, and `tz`. Supply either `member_id` or `route_id`. A custom period requires both dates as Unix timestamps in seconds. For CSV, pass `columns` as an array of column names. The SDK preserves supplied values, including zero and false, and does not add default filters.

The result is a `Buffer` in Node.js or an `ArrayBuffer` in browsers. This applies to every format, including JSON: the SDK preserves file bytes and bypasses JSON response validators. Decode a text file only when its format and encoding are known. HTTP failures use the usual SDK error callback or rejected promise.

```javascript
const { Route4Me } = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Tracking.exportHistory({
    member_id: Number(process.env.ROUTE4ME_MEMBER_ID),
    format: "csv",
    time_period: "today",
}).then(bytes => process.stdout.write(bytes))
```

The standalone [tracking export example](../../code-examples/tracking-export-v5.js) reads `ROUTE4ME_API_KEY` and `ROUTE4ME_MEMBER_ID` from the environment. Run `node code-examples/tracking-export-v5.js` to write today's CSV export to standard output. Importing the example does not send a request.
