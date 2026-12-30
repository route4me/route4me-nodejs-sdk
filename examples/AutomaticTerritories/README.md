# Automatic territory examples

Set `ROUTE4ME_API_KEY` and run these commands from the repository root.

| Operation | Command |
| --- | --- |
| Create one job from the 200 bundled addresses, with mode `0` and empty parameters | `node examples/AutomaticTerritories/create-job.js` |
| Read the status of an existing job | `node examples/AutomaticTerritories/getJobStatus.js JOB_ID` |
| Read the result of an existing job | `node examples/AutomaticTerritories/getJobResult.js JOB_ID` |

Each command prints the full response as JSON once its request finishes.
Use the `job_id` from the creation response as `JOB_ID` in the read commands.
