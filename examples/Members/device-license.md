# Device license verification

`Members.verifyDeviceLicense(data, callback)` verifies a device license or adds
a device record through `POST /api/device/verify_device_license.php`. Supply
`device_id`, `device_type`, and `format` (usually `json`). The identifiers are
sent in both the query and JSON body, following the current Java and PHP SDKs.
The method supports callbacks and promises without changing the input object.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Members.verifyDeviceLicense({
  device_id: process.env.ROUTE4ME_DEVICE_ID,
  device_type: process.env.ROUTE4ME_DEVICE_TYPE,
  format: "json"
}).then(response => console.log({ status: response && response.status }))
  .catch(() => console.error("Unable to verify device license"))
```

The complete decoded JSON response is returned, including false status values.
The endpoint can also return plain text for an invalid device; that text is
returned unchanged. Do not treat receiving a response as proof of a valid license.

Set `ROUTE4ME_API_KEY`, `ROUTE4ME_DEVICE_ID`, and `ROUTE4ME_DEVICE_TYPE` in your
environment, then explicitly run:

```text
node examples/Members/verify-device-license.js
```

The example may add a device record. It displays only the JSON status and whether
the reply was text; it does not print the device record or raw provider errors.
Importing the example sends no request. No purchase token or receipt is needed
by this method. User-license purchase uses the separate
`/api/member/user_license.php` endpoint.

## Contract references

The current [Java TrackingManager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/tracking/TrackingManager.java)
documents device verification, the duplicated query/body identifiers, and text
responses. [PHP Member.addDeviceRecord](https://github.com/route4me/route4me-php-sdk/blob/0c49a0a3d9e7a2e4dafb8b2607bfcc97fa61656c/src/Route4Me/Members/Member.php)
uses that same request shape. [Python Members.verify_device_license](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/members.py)
documents the three JSON fields.

The historical asset route endpoint `/api/asset/find_route.php` is documented
as returning 404 by the Java manager. Its current asset lookup uses
`/api.v4/status.php?tracking=...`, already available as
`Tracking.getAssetTracking(tracking, callback)` in this SDK.
