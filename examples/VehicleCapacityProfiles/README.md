# Vehicle capacity profiles

Set `ROUTE4ME_API_KEY` in your environment and run these examples from the repository root. Supply your own profile ID. Create, update and delete change the account's capacity profiles.

| Operation | Command |
| --- | --- |
| Create a profile with a maximum weight in kilograms | `node examples/VehicleCapacityProfiles/create.js "Small van" 750` |
| List a page of profiles | `node examples/VehicleCapacityProfiles/list.js 1` |
| Read one profile | `node examples/VehicleCapacityProfiles/get.js PROFILE_ID` |
| Change its name | `node examples/VehicleCapacityProfiles/update.js PROFILE_ID "City van"` |
| Delete it | `node examples/VehicleCapacityProfiles/delete.js PROFILE_ID` |

The scripts display selected profile fields. When imported, each example accepts a `VehiclesV5` resource and an argument array and returns the SDK response.
