# SPEC-006 — Recovery eligibility

Status and observed results in [Verification](../verification/results.md). See [Product contract](../PRODUCT-SPEC.md) and [invariants](../../INVARIANTS.md).

- **006.1** Given no confirmed gap, when an embedded or unsupported document is received, then report incomplete or unsupported and never substitute other content.
- **006.2** Given a reproducible gap, when enabling one extra source, then require an approved decision record, identity match, shared budget and two live verified pages.
- **006.3** Given an anonymous public Google Sheets editor URL, derive the workbook ID and requested numeric tab. Reject conflicting fragments, ranges, unknown parameters, access redirects and unlisted tabs. Use the first listed tab when the link does not specify one. Never follow an arbitrary link in a spreadsheet.
- **006.4** Retrieve the public HTML index and one same-workbook HTML grid. Match both publisher URLs, tab ID, column IDs, row labels and end marker. Preserve the workbook title, tab name, visible rows, blank and merged cells, safe links and formatted values in order. No editor controls, hidden data, script execution, inferred cell values or stored answers.
- **006.5** Pace all requests to this publisher at least one second apart. Both calls share the 30-second deadline, pinned transport, four slots and a 12 MiB aggregate input ceiling. Process table chunks separately, cap clean output at 10 MiB and preserve the 10 MiB direct-source limit. A measured 11,387,233-byte historical grid exceeds the direct default.
- **006.6** Report actual retrieval method, recovery count, bytes and trace. Prove the full table against an independent ordered cell comparison. Freeze the release before choosing ten other workbook IDs and run them twice remotely.

ShipFast reference · browserless-failover.ts (budget only)

T-007, T-012, T-014, T-017 · Run `rtk bun test src/recovery src/retrieval tests/integration`. See the [worksheet decision](../decisions/002-worksheet-recovery.md) for tradeoffs. Production claims require the separate live observations in SPEC-000.
