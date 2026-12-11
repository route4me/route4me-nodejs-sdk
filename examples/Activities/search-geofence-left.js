"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchGeofenceLeft = readAccountActivities({ activity_type: "geofence-left" })

if (require.main === module) run(searchGeofenceLeft)
module.exports = searchGeofenceLeft
