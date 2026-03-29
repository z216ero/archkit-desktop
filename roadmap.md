# Roadmap

## Completed Scope

- Electron / React shell
- versioned `.archkit` project format
- manual landscape editing
- system details and passport editing
- typed application commands for core mutations

## Direction Change

- legacy repository ingestion is no longer an active product path;
- repository analysis belongs to external AI via GitHub MCP and Context7 MCP;
- application mutations should be routed through typed commands and the adapter layer.

## Next Steps

1. Finish the MCP-compatible command layer coverage for remaining UI actions.
2. Polish the tree/explorer navigation and selection sync.
3. Expand read-only query operations for automation.
4. Wrap the adapter as a real MCP surface over IPC or a local bridge.
5. Add AI-driven project mutation workflows with review.

## Non-Goals For Now

- legacy repository ingestion flow;
- external network API;
- websocket automation;
- collaborative editing;
- heavy dependency analysis.
