# Vehicle profiles

From the SDK repository root, set `ROUTE4ME_API_KEY` and supply the IDs for your account. The create example makes a custom profile that can be updated. Update and delete affect the profile whose ID you supply.

Before creating a profile, edit the measurements and units in `create.js`.
The sample uses metres for height, width and length and kilograms for weight
and maximum weight per axle. Use your vehicle's actual measurements.

**A name-only update can clear `hazmat_types`.** Read the profile with `getProfile`
and send its current `hazmat_types` with the name if those settings must be retained.

| Operation | Command |
| --- | --- |
| Create | `node examples/VehicleProfiles/create.js ROOT_MEMBER_ID "Delivery van"` |
| List | `node examples/VehicleProfiles/list.js 1` |
| Get | `node examples/VehicleProfiles/get.js PROFILE_ID` |
| Update | `node examples/VehicleProfiles/update.js PROFILE_ID "Delivery van B"` |
| Delete | `node examples/VehicleProfiles/delete.js PROFILE_ID` |

The list command sets `with_pagination: true` and reads 20 profiles per page. Importing a script gives you a function that accepts the client's `VehiclesV5` resource and returns its full response.
