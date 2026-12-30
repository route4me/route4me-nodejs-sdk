"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchMemberDeleted = readAccountActivities({ activity_type: "member-deleted" })

if (require.main === module) run(searchMemberDeleted)
module.exports = searchMemberDeleted
