# Findings about a guard or a predicate

Two shapes that cost a round each when missed:

- **A guard that restates a domain notion** (« a real sale », « the level a row leaves », « a
  stated level ») — grep how the repository already states it and reuse that constant, or copy it verbatim and say so. Re-deriving it by hand
  is how a pickup, a refund or a null product each became their own round.
- **A guard added in one query** — a page usually reads the same predicate on three surfaces: the
  row badge, the row preview and the write (and the bulk preview). A guard that lives in the write
  alone leaves the row offering a button that fails, and the row unreachable by any correction.
  Put it in the shared predicate, or make the write degrade (take no leg) rather than refuse.
