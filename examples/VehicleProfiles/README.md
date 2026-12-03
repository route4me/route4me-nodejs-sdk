# Vehicle profiles

From the SDK repository root, set `ROUTE4ME_API_KEY` and supply the IDs for your account. The create example makes a custom profile that can be updated. Update and delete affect the profile whose ID you supply.

| Operation | Command |
| --- | --- |
| Create | `node examples/VehicleProfiles/create.js ROOT_MEMBER_ID "Delivery van"` |
| List | `node examples/VehicleProfiles/list.js 1` |
| Get | `node examples/VehicleProfiles/get.js PROFILE_ID` |
| Update | `node examples/VehicleProfiles/update.js PROFILE_ID "Delivery van B"` |
| Delete | `node examples/VehicleProfiles/delete.js PROFILE_ID` |

The list command reads 20 profiles per page. Importing a script gives you a function that accepts the client's `VehiclesV5` resource and returns its full response.
