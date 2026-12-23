# Call an API, let the user choose, POST the selection

Query a REST API, turn part of its nested response into cards or dropdown options, then POST what the user picked to another endpoint.

| # | Node | Does | File |
|---|---|---|---|
| 1 | HTTP connector, REST API call | Queries the API | [`api-response.json`](api-response.json) (sample result) |
| 2 | Functions connector, custom function | Extracts the entities the page needs | [`parse-response.js`](parse-response.js) |
| 3 | HTTP connector, Custom HTML Template | Shows the choices | [`template.html`](template.html) + [`script.js`](script.js), or [`template-dropdown.html`](template-dropdown.html) |
| 4 | Functions connector, custom function | Checks the selection and builds the request body | [`build-payload.js`](build-payload.js) |
| 5 | HTTP connector, REST API call | POSTs the body | [`post-body.json`](post-body.json) (sample) |

Both API calls run on DaVinci's servers, so **the API token never reaches the browser**. Don't call the APIs from the page's script.

## 1. Query the API

| Setting | Value |
|---|---|
| Method | `POST`, or `GET` if your API uses query parameters |
| URL | `https://api.example.com/query` |
| Headers | `Authorization: Bearer <token variable>`, `Content-Type: application/json` |
| Body | `{ "userId": "<ID of the signed-in user>" }` |

Take the user ID from an earlier authentication step, never from a form field. Send failed calls to an error page instead of on to step 2.

## 2. Parse the response

| Input | Map from |
|---|---|
| `response` | Step 1's response body |

To use a different API, change the loops and the field names in `parse-response.js`. It returns only what the page shows, because everything passed to the page is visible in the browser.

## 3. Show the choices

Add [`input-schema.json`](input-schema.json), then map `items` to step 2's `items` output. Add `selection` (string) to the Output Fields List.

- **Cards, choose several:** `template.html` with `script.js`. `selection` is a JSON array of IDs.
- **Dropdown, choose one:** `template-dropdown.html`, with no script. `selection` is a single ID.

Step 4 accepts either.

## 4. Check the selection and build the body

| Input | Map from |
|---|---|
| `selection` | Step 3's `selection` output |
| `items` | Step 2's `items` output, **not** anything from the page |
| `userId` | The same user ID as step 1 |
| `requestId` | `{{global.interactionId}}` |

A user can edit the page and submit any ID. The function only accepts IDs that step 2 offered. If `valid` is `false`, branch back to step 3 or to an error page.

## 5. POST it

Same headers as step 1, with step 4's `payload` output as the raw body.

- Many event endpoints reply `202 Accepted`. That means received, not processed, so word the confirmation page to match.
- Event IDs combine `requestId` and the item ID, so a retry sends the same IDs. If your API ignores repeats of an ID, retries are safe. Submitting the same item twice in one flow run also reuses its ID.

## Tested

The functions, both templates and the script were tested together with the sample data in a simulated browser. The API calls and the mappings between nodes need a live flow, so they weren't.
