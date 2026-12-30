"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const getActivities = readAccountActivities({ limit: 10, offset: 0 })

if (require.main === module) run(getActivities)
module.exports = getActivities
