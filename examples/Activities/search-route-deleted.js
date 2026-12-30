"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchRouteDeleted = readAccountActivities({ activity_type: "route-delete" })

if (require.main === module) run(searchRouteDeleted)
module.exports = searchRouteDeleted
