"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchMemberCreated = readAccountActivities({ activity_type: "member-created" })

if (require.main === module) run(searchMemberCreated)
module.exports = searchMemberCreated
