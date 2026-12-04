# Formatted route tracking history

Set `ROUTE4ME_API_KEY` and `ROUTE4ME_ROUTE_ID` for a route you can read. To write today's CSV to a new file, run:

```sh
node examples/Tracking/get-formatted-history.js > tracking.csv
```

Set `ROUTE4ME_FORMAT` to `json`, `xml`, `csv` or `txt`. The command writes the response bytes to standard output. In your application, `Tracking.getFormattedRouteTrackingHistory(routeId, options, callback?)` returns those bytes as a Buffer in Node.js or an ArrayBuffer in a browser.

`ROUTE4ME_TIME_PERIOD` defaults to `today`. It also accepts `yesterday`, `thismonth`, `7days`, `14days`, `30days`, `60days`, `90days`, `all_time` and `custom`. For a custom period, supply both `ROUTE4ME_START_SECONDS` and `ROUTE4ME_END_SECONDS` as Unix timestamps in seconds.

The method makes one GET request to `/api/track/get_device_location.php` under the client's V4 base URL. Use `Tracking.getRouteTrackingHistory` for its existing parsed result. [Tracking history request schema](https://github.com/route4me/route4me-json-schemas/blob/af8c169776ecf14fd9d565ba0ea411dcdae358a3/TrackingHistory_request.json)
