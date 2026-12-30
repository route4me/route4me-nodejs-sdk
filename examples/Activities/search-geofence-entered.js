"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchGeofenceEntered = readAccountActivities({ activity_type: "geofence-entered" })

if (require.main === module) run(searchGeofenceEntered)
module.exports = searchGeofenceEntered
