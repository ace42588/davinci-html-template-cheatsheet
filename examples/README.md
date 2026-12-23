# Examples

Each folder holds the pieces of one **Custom HTML Template** node. The exception is [`13-api-select-and-post`](13-api-select-and-post/), which covers a whole flow and has its own README. All data is invented.

| File | Paste into |
|---|---|
| `template.html` | HTML Template |
| `script.js` | Script |
| `input-schema.json` | Input Schema |
| `sample-data.json` | Nowhere. It shows the shape of data to map to each input |

If a folder has no `input-schema.json`, the node needs no custom inputs.

**Notes**

- Add every field you want to use later, such as `email` or `result`, to the node's Output Fields List.
- `02-generated-form`: `sample-data.json` shows what the Output Fields List looks like to the template. Configure those fields in the node.
- `11-debug-panel`: DaVinci replaces `{{settings.logLevel}}` before the page loads. The panel appears when the flow's log level is Debug (3).
- `12-auto-advance`: relies on DaVinci's polling, so it hasn't been tested outside a flow.

The templates are unstyled on purpose.
