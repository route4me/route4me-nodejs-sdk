"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchNotesInserted = readAccountActivities({ activity_type: "note-insert" })

if (require.main === module) run(searchNotesInserted)
module.exports = searchNotesInserted
