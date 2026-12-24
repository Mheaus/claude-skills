# Linear actions

`wn`, `next` and `autonext` use these actions. The names and the parameters of the Linear tools
change between server versions. This file names the action, not the tool.

**Before the first action**, find the connected Linear server in the tool list and load its tools
with one ToolSearch call. Read each schema before you call the tool. Never call a tool name from
memory.

| Action | What the result must give |
|---|---|
| **List the open tickets** of a team, or of a project | Only the status `Todo`, no archived ticket, 30 at most: title, priority, estimate, project, assignee, URL |
| **Read a ticket** | The full description, the status, the assignee, the blocking relations, the suggested branch name |
| **List the projects** of a team | Name, status, date of the last update |
| **Claim a ticket** | Status `In Progress`, assigned to the current user |
| **Release a ticket** | Status `Todo`, no assignee |
| **Comment on a ticket** | The comment is on the ticket |

- Many tools take an internal id, not a name or a key such as `ABC-12`. Read the ticket, the team or
  the current user first to get that id. Do not assume that "me" is a valid assignee.
- A filter on the status can be a name (`Todo`) or a type (`unstarted`). A type can cover more than
  one status: check the status name of each result.
- **After each write, read the ticket again** and compare the status and the assignee.
- If no Linear tool is connected, say so and stop. Do not guess the tickets from the git history.
