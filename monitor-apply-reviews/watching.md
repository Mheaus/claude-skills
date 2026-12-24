# The watch: delays, late reviewers, resume

The watch stops after 20 minutes of quiet with settled checks. The cap is 45 minutes. Measured on
2026-08-14/15 across four pull requests: the second reviewer landed 14, 25, 28 and 33 minutes after
a push. A ten-minute window closed just before it each time. Two of those late findings were real
functional defects.

The watch stops on quiet, maybe before a far `until=`. If a reviewer still owes a review at that
time, start a Monitor that sleeps until one minute after `until=`, then read the head again and ask
once if nothing arrived.

A reviewer that returns from a quota does not always come back by itself. When the clock passes its
`until=` plus one minute and the watch shows no review of the head from it, ask it once (§3).

Monitors die with the session. After a resume, take stock again (§1) before trusting anything,
and re-arm the watch; stop the watch of the previous head when you push a new one, or two
monitors report the same check twice. Resolve threads with a GraphQL variable
(`-f query='mutation($id: ID!) {…}' -f id=<thread>`): interpolating the id into the query string
breaks on the shell's quoting and reports « malformed ».
