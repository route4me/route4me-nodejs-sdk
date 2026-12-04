# Forward geocoding

Set `ROUTE4ME_API_KEY` and run either command from the repository root. Quote
the address so the shell passes it as one argument.

| Promise implementation | Command |
| --- | --- |
| Native | `node examples/Geocoding/forward-geocode-address.js "Los Angeles International Airport, CA"` |
| Bluebird | `node examples/Route4Me/options-promise-bluebird.js "Los Angeles International Airport, CA"` |

Each command prints the complete result of `Geocoding.forward`, including an
empty result when the service returns no matches. The Bluebird example uses the
repository's development dependency and shows how to pass a custom promise
constructor to the SDK. A failed request sets a nonzero exit status.
