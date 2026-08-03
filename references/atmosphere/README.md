# Atmosphere Source Intake

`source-manifest.json` is the current source-of-record list for the Atmosphere
System. It is a manual manifest: no document is automatically converted into
graph data just because it appears here. Extracted candidate claims are kept in
`claims.json` and `claims-additional.json` until they pass review.

## Manual extraction workflow

1. Choose one source and identify the relevant section or page range.
2. Extract text with page layout preserved, for example. The SSP 51721 working
   copy is stored under `references/atmosphere/sources/`; other sources remain
   linked by their canonical NASA URL in the manifest.

   ```bash
   pdftotext -layout -f 20 -l 40 source.pdf /tmp/atmosphere-source.txt
   ```

3. Read the extracted text against the PDF page itself, especially for tables,
   figures, footnotes, and scanned pages.
4. Create a candidate claim with its source ID, page/section locator, short quote
   or summary, applicability, and proposed graph entity/relationship.
5. Review the claim and mark it approved, rejected, or deferred. A new
   extraction remains `candidate` until this review happens.
6. Only approved claims become domain records or Neo4j seed data.

## Claim rules

- A source record is not evidence for every statement in the document.
- Every approved claim needs a page or section locator.
- Current ISS hardware, historical operations, agency standards, and proposed
  technologies must remain distinguishable.
- Do not infer a component, relationship, or numeric limit from a broad statement
  without recording the inference and lowering its evidence level.
- Keep simulated telemetry and project assumptions separate from documented facts.

## Planned claim record

The future claim file should carry at least:

```text
claimId
sourceId
subjectId
predicate
objectId or value
pageNumber or section
excerptOrSummary
applicability
claimType
evidenceLevel
reviewStatus
reviewer
reviewedAt
```

The first targeted extraction pass is recorded in `claims.json` and
`claims-additional.json`. It covers the atmosphere-relevant sections of every
source currently in the manifest. The additional file deliberately keeps
current hardware, historical operations, standards, and proposed technologies
as separate applicability classes.

The current claim set has been accepted by the project owner. The next work is
to map approved claims to stable domain IDs and update graph seed data only for
the claims that fit the Phase 1 scope.
