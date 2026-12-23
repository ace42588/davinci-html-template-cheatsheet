# DaVinci HTML Template Cheatsheet

Tips, tricks and undocumented behaviour for the HTTP connector's **Custom HTML Template** node. Runnable versions of the main recipes are in [`examples/`](examples/).

> Unofficial notes. Not affiliated with, endorsed by or supported by Ping Identity.

Ping documents the [SK components](https://docs.pingidentity.com/davinci/flows/davinci_sk_components.html) and [SK attributes](https://docs.pingidentity.com/davinci/flows/davinci_sk_attributes.html). I found no mention there of what sits underneath: **your HTML is a [Handlebars](https://handlebarsjs.com/guide/) template, compiled in the browser and re-rendered by React every time component state changes.** Most of the tricks below follow from that.

**How far to trust each item**

| Mark | Meaning |
|---|---|
| ✅ | Tested in a simulated browser with the June 2022 version of the standard flow player (Handlebars 4.7.7) |
| 👁 | Seen in working flows, but it depends on DaVinci's server or a real browser, so it wasn't part of that test |
| 💭 | Not confirmed. Check before relying on it |

The hosted player may have changed since 2022. Re-test anything important in your own environment.

**Contents:** [Top 10](#top-10) · [How it works](#1-how-a-template-becomes-a-page) · [Data](#2-getting-data-into-a-template) · [Handlebars](#3-handlebars-quick-reference) · [Live templates](#4-live-templates-ui-logic-without-javascript) · [Recipes](#5-recipes) · [JavaScript](#6-custom-script) · [Buttons and forms](#7-buttons-forms-and-what-gets-submitted) · [Auto-advance and polling](#8-auto-advance-and-polling) · [Debugging](#9-debugging) · [Gotchas](#10-gotchas) · [Security](#11-security) · [Examples](#12-examples)

---

## Top 10

1. **Templates are live.** `{{#if more}}…{{/if}}` shows and hides as the user ticks `<input type="checkbox" id="more">`. No JavaScript. ✅ [§4](#4-live-templates-ui-logic-without-javascript)
2. **Pass an object to JavaScript** with `const data = {{{skjson myInput}}};`. No quotes, no `JSON.parse`. ✅ [§6](#pass-data-in-safely)
3. **`{{log this}}`** prints everything the template can see to the browser console. ✅ [§9](#9-debugging)
4. **`<pre>{{skjson myInput}}</pre>`** pretty-prints JSON automatically. ✅ [§9](#9-debugging)
5. **`[[[ … ]]]` is `{{{ … }}}`**, so you can write SK components by hand, including inside loops. ✅ [§5](#one-button-per-item)
6. **Inline partials** (`{{#*inline "row"}}`) give you reusable, even recursive, markup. ✅ [§3](#partials)
7. **`{{lookup pack userLanguage}}`** gives you i18n, with instant switching. ✅ [§5](#translations-with-instant-switching)
8. **Any DOM event can advance the flow:** hide a form and an `skbutton`, fill the field, call `.click()`. ✅ [§6](#submit-from-javascript)
9. **`{{#ifEquals '}}{{global.x}}' '}}3'}}`** compares a flow value without an input schema. ✅ browser half, 👁 server half [§2](#compare-a-flow-value-without-an-input-schema)
10. **`0` and `false` inputs arrive as nothing.** `{{count}}` is blank when `count` is `0`. ✅ [§10](#10-gotchas)

---

## 1. How a template becomes a page

Two different engines process `{{ }}`. Knowing which one owns an expression explains most surprises.

| # | Where | What happens |
|---|---|---|
| 1 | **DaVinci server** 💭 | Replaces flow paths such as `{{global.…}}` and `{{local.<nodeId>.…}}` with values. Leaves the rest alone |
| 2 | Browser | Decodes `[[[name###base64###…]]]` (what the `{}` picker inserts) ✅ |
| 3 | Browser | Rewrites `[[[` to `{{{` and `]]]` to `}}}` ✅ |
| 4 | Browser | Compiles with Handlebars and runs it against props + state ✅ |
| 5 | Browser | Sanitizes with DOMPurify ✅ |
| 6 | Browser | Converts to React elements, swapping in SK components and controlled inputs ✅ |

Steps 2–6 repeat on **every state change**: each keystroke, tick, validation error or loading state.

| Field | Server values | Handlebars | When it runs |
|---|---|---|---|
| HTML Template | yes 👁 | yes ✅ | every render |
| Script | yes 👁 | yes ✅ | **once**, when the node mounts |
| CSS | yes 👁 | **no** ✅ | every render |

Some custom flow players add `@@key@@` translation markers. **The standard player doesn't support them** and prints `@@…@@` literally.

---

## 2. Getting data into a template

### Option A: input schema (gives you real Handlebars data)

Add a property to the node's Input Schema, then map a flow value to it in the node's settings.

```json
{
  "type": "object",
  "properties": {
    "users": {
      "type": "array",
      "displayName": "Users",
      "propertyName": "users",
      "preferredControlType": "textField",
      "enableParameters": true
    }
  }
}
```

`{{#each users}}`, `{{users.[0].name}}` and `{{skjson users}}` now work. Use this whenever you need to loop, compare or test a value.

### Option B: direct flow paths (server substitution)

Quick for printing one value. The browser only sees the finished text, so you can't loop over it. 👁

| Path | Value |
|---|---|
| `{{local.<nodeId>.payload.output.…}}` | Another node's output |
| `{{global.variables.X}}` | Flow instance variable |
| `{{global.flow.variables.X}}` | Flow variable |
| `{{global.company.variables.X}}` | Company variable |
| `{{global.userInfo.variables.X}}` | User variable |
| `{{global.parameters.X}}` | Flow input parameter |
| `{{global.companyId}}` `{{global.flowId}}` `{{global.flowVersionId}}` `{{global.interactionId}}` | Execution identifiers |
| `{{global.ip}}` `{{global.userAgent}}` `{{global.origin}}` `{{global.cookies}}` `{{global.originCookies}}` | Request details |
| `{{global.skOpenId.client_id}}` `.login_hint` `.acr_values` | Incoming OIDC request |
| `{{global.subFlowUi}}` `{{global.subFlowApi}}` | Whether this is running as a subflow |
| `{{global.eventTimestamp}}` `{{global.eventTimestampHumanReadable}}` | Time |

**Lesser-known roots.** 👁 These resolve too:

`history` · `local` · `settings` · `outputParameters` · `outputs` · `states` · `currentState` · `transitions[0]` · `idMapping` · `version` · `global`

`{{settings.logLevel}}` is the handy one: it lets a page change with the flow's own log level.

> Don't give an input-schema property one of these names. The server may replace it before Handlebars runs. Use names like `flowHistory` and `flowSettings`. 💭

### Option C: values the player already holds ✅

The player flattens its own props into the template context, so these work without any setup:

`companyId` · `flowId` · `connectionId` · `capabilityName` · `id` (node ID) · `interactionId` · `formFieldsList` · `buttonLoadingState`

They're available in the script as well.

### Compare a flow value without an input schema

`{{#ifEquals {{settings.logLevel}} 3}}` can't work, because the braces nest. The fix:

```handlebars
{{#ifEquals '}}{{settings.logLevel}}' '}}3'}}
  <details><summary>Debug</summary>…</details>
{{/ifEquals}}
```

- The extra `}}` closes the first `{{` as far as the server is concerned, leaving `{{settings.logLevel}}` as a clean token. 💭
- The browser receives `{{#ifEquals '}}3' '}}3'}}`. Handlebars allows `}}` inside a quoted string, so it compares `'}}3'` with `'}}3'`. ✅

Both sides need the `}}` prefix. The comparison is always between strings.

---

## 3. Handlebars quick reference

All ✅ unless marked.

| Write | Get |
|---|---|
| `{{x}}` | Value, HTML-escaped |
| `{{{x}}}` or `[[[x]]]` | Value as raw HTML (still sanitized in the HTML field) |
| `{{a.b}}` or `{{a/b}}` | Nested property |
| `{{list.[0]}}` | Array item |
| `{{a.[my.dotted key]}}` | Key containing dots, spaces or symbols |
| `{{list.length}}` | Length |
| `{{../x}}` | `x` from the parent scope |
| `{{@index}}` `{{@key}}` `{{@first}}` `{{@last}}` | Loop position, object key |
| `{{#each xs as \|x\|}} {{x.id}} {{/each}}` | Named loop item, clearer than `../` |
| `{{#each xs}}…{{else}}None{{/each}}` | Empty state |
| `{{#each obj}}{{@key}}: {{this}}{{/each}}` | Loop over an object |
| `{{#with obj}}…{{else}}…{{/with}}` | Change scope, with fallback |
| `{{#unless x}}…{{/unless}}` | Inverse `if` |
| `{{lookup obj key}}` | Property whose name is in a variable |
| `{{#if (lookup obj key)}}` | Nested helper call |
| `{{~x~}}` | Trim surrounding whitespace |
| `{{!-- note --}}` | Comment that is never executed |
| `\{{x}}` | Literal `{{x}}` |

**Helpers the player adds**

| Helper | Use |
|---|---|
| `ifEquals a b` | Strict `===`. Supports `{{else}}` and chaining |
| `skjson x` | `JSON.stringify(x)` |
| `skcomponent "name" key=value` | SK component markup. Needs `[[[ ]]]` or `{{{ }}}`; plain `{{ }}` prints the HTML as text |

There's no `and`, `or`, `gt` or arithmetic, and `Handlebars` isn't exposed to the page, so you can't register helpers. Nest blocks, or work the value out in a function node first.

**Switch statement**

```handlebars
{{#ifEquals type "SMS"}}Text message
{{else ifEquals type "EMAIL"}}Email
{{else}}Other{{/ifEquals}}
```

### Partials

Define at the top of the HTML field, use anywhere below. Parameters become variables.

```handlebars
{{#*inline "field"}}
<div class="mb-4 form-floating">
  <input id="{{id}}" class="form-control" type="{{#if type}}{{type}}{{else}}text{{/if}}" placeholder="{{label}}">
  <label for="{{id}}">{{label}}</label>
</div>
{{/inline}}

<form id="profileForm">
  {{> field id="email" label="Email" type="email"}}
  {{> field id="nick" label="Nickname"}}
</form>
```

- **Pass in what you need.** `../` inside a partial doesn't reliably reach the caller's scope.
- **Choose one at run time:** `{{> (lookup . "partialName")}}`, where `partialName` is an input.
- **Recurse** for trees and menus:

```handlebars
{{#*inline "node"}}
<li>{{name}}{{#if children}}<ul>{{#each children}}{{> node}}{{/each}}</ul>{{/if}}</li>
{{/inline}}
<ul>{{> node tree}}</ul>
```

---

## 4. Live templates: UI logic without JavaScript

Every `input`, `select` and `textarea` with an `id` stores its value in component state **under that id**, and state is part of the template context. Your form fields are therefore template variables, and they update as the user types. All ✅.

**Show a section when a box is ticked**

```handlebars
<input type="checkbox" id="byoidp"> <label for="byoidp">Bring your own IdP</label>
{{#if byoidp}}
  <input id="issuer" placeholder="Issuer URL">
{{/if}}
```

**Depend on a dropdown**

```handlebars
<select id="country"><option value="">Choose…</option><option value="us">US</option></select>
{{#ifEquals country "us"}}<input id="state" placeholder="State">{{/ifEquals}}
```

**Echo input, or require consent**

```handlebars
<input id="nick"> <p>Hi {{nick}}</p>

<input type="checkbox" id="agree">
<button type="button" {{#if agree}}{{else}}disabled{{/if}}>Continue</button>
```

For an `skbutton`, use `data-skrequiredinputs="nick, agree"` instead. It manages `disabled` itself.

**Two pages in one node.** Hide with `hidden` rather than `{{#if}}`, so every field stays in the form and gets submitted:

```handlebars
<div {{#ifEquals step "2"}}hidden{{/ifEquals}}>…page 1…</div>
<div {{#ifEquals step "2"}}{{else}}hidden{{/ifEquals}}>…page 2, confirming {{email}}…</div>
```

`step` can be any field with `id="step"`. Set it from a script with [`setField`](#set-a-field-from-javascript).

**Other live values**

| Expression | Is set when |
|---|---|
| `{{#if buttonLoadingState.btnNext}}` | The `skbutton` with `id="btnNext"` is waiting for a response |
| `{{#if friendlyMessage}}` | The last request returned an error with a friendly message |
| `{{riskPayload}}` or your `propertyName` | An `skrisk`, `skfraud` or similar component has finished collecting |

**Radio buttons differ.** Live state uses each radio's **`id`**, but submission uses its **`name`**. `{{plan}}` stays empty for `name="plan"`.

---

## 5. Recipes

### Generate a form from the Output Fields list ✅

`formFieldsList` is already in the context, so the form can follow the node's configuration:

```handlebars
<form id="myForm">
{{#each formFieldsList}}{{#if displayName}}
  {{#ifEquals preferredControlType "textField"}}
    <input id="{{propertyName}}" placeholder="{{displayName}}"
           type="{{#if hashedVisibility}}password{{else}}text{{/if}}">
  {{/ifEquals}}
  {{#ifEquals preferredControlType "toggleSwitch"}}
    <label><input id="{{propertyName}}" type="checkbox"> {{displayName}}</label>
  {{/ifEquals}}
{{/if}}{{/each}}
</form>
```

`{{#if displayName}}` skips `buttonValue`, which has no display name.

### One button per item ✅

```handlebars
{{#each items}}
  <p>{{description}}</p>
  [[[skcomponent "skbutton" id=id label=name value=id buttonType="next-event"]]]
{{/each}}
```

Or as plain HTML:

```handlebars
<button type="button" id="item_{{id}}" data-skcomponent="skbutton"
        data-skbuttontype="next-event" data-skbuttonvalue="{{id}}">Add to order</button>
```

The next node reads the choice from `buttonValue`. The page builder's base64 components can't take loop variables, so write these by hand.

### Dropdown from an API response ✅

```handlebars
<select id="product">
  <option value="">Choose…</option>
  {{#each products}}
  <option value="{{name}}" {{#ifEquals name ../current}}selected{{/ifEquals}}>{{name}}</option>
  {{/each}}
</select>
```

### Pre-ticked consent matrix ✅

One checkbox per provider and data type. `lookup .` tests whether the current object has a given key.

```handlebars
{{#*inline "consents"}}
{{#each types}}
  <input type="checkbox" id="{{../provider}}.{{id}}"
    {{#with (lookup ../existing ../provider)~}}{{#if (lookup . ../id)}}checked{{/if}}{{/with}}>
  <label for="{{../provider}}.{{id}}">{{displayName}}</label>
{{/each}}
{{/inline}}

{{#each providers}}
  <h4>{{name}}</h4>
  {{> consents provider=id types=../dataTypes existing=../existingConsents}}
{{/each}}
```

### Translations with instant switching ✅

Inputs: `availableLanguages` (`{"en": {"greeting": "Hello"}, "fr": {…}}`), `userLanguage` and `title` (a translation **key**, such as `greeting`).

```handlebars
<select id="userLanguage">
  <option value="en">English</option>
  <option value="fr">Français</option>
</select>

{{#with (lookup availableLanguages userLanguage) as |lang|}}
  <h1>{{lookup lang ../title}}</h1>
{{else}}
  {{#with availableLanguages.en as |lang|}}<h1>{{lookup lang ../title}}</h1>{{/with}}
{{/with}}
```

The dropdown's `id` matches the input name, so choosing a language overrides the input and re-renders the page. The same lookup handles nested groups, such as progress steps: `{{lookup lang/progress @key}}`.

### Theme from the PingOne API

Handlebars doesn't run in the CSS field. Pass values in through CSS variables:

```handlebars
<div style="--brand: {{themeConfig.buttonColor}}; --card: {{themeConfig.cardColor}}">…</div>
```

```css
.btn-primary { background: var(--brand); }
```

✅ A `<style>` tag in the HTML field also works, **unless it's the very first thing in the template**, where the sanitizer drops it. Leave a space before the CSS brace: `{ color: {{c}} }`. Written as `{{c}}}`, it's a parse error.

👁 Direct server paths do work in the CSS field: `background: {{local.<nodeId>.payload.output.….cardColor}};`

---

## 6. Custom Script

- Runs **once per mount**, wrapped in `(function(){ … })()`. To share something, assign it to `window`. ✅
- `<script>` tags in the HTML field are removed. ✅
- To load a library, use the flow's Custom JavaScript settings (`jsLinks`), or `[[[skcomponent "skscriptloader" cdn="https://…"]]]`. That component loads asynchronously and doesn't wait, so check the library exists before using it. ✅
- Both also take `data:text/javascript;base64,…` URIs for small inline scripts. 👁
- Keep shared utilities in a company variable and drop them in with `{{global.company.variables.jsUtilities}}`. 👁

**Standard start-up wrapper:**

```js
const start = () => { document.getElementById('email')?.focus(); };
document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', start)
  : start();
```

### Pass data in safely

| Situation | Use | |
|---|---|---|
| Input is an object or array | `const x = {{{skjson x}}};` | ✅ |
| Input is a plain string | `const x = {{{skjson x}}};` | ✅ |
| Input is a string of JSON | `const x = JSON.parse({{{skjson x}}});` | ✅ |
| Direct path to an object | `const x = {{local.<nodeId>.payload.output.body}};` | 👁 |

These two forms are common, and both break on ordinary data:

```js
JSON.parse('{{{skjson cards}}}')            // ✗ breaks on any apostrophe: O'Brien
JSON.parse(`{{local.<nodeId>.payload}}`)    // ✗ breaks on any escaped quote: \"
```

**Per row:** put JSON in a data attribute. Double braces are right here, because the escaping is what makes it safe. ✅

```handlebars
{{#each requests}}<div class="row" data-request="{{skjson this}}">…</div>{{/each}}
```

```js
const request = JSON.parse(document.querySelector('.row').dataset.request);
```

### Handlebars blocks that don't upset the editor ✅

Hide the block tags in JavaScript comments, so the script is still valid JavaScript to a linter:

```js
const params = {};
/*
{{#each formFieldsList}}{{#if value}}*/
params[{{{skjson propertyName}}}] = {{{skjson value}}};
/*{{/if}}{{/each}}
*/
```

Handy for passing in structured values such as WebAuthn options.

### Submit from JavaScript

The most reusable pattern here. It suits QR scanners, WebAuthn, web push and geolocation:

```html
<form id="hiddenForm" style="display:none">
  <input type="hidden" id="result">
</form>
<button id="dvSubmit" style="display:none" data-skcomponent="skbutton"
        data-skbuttontype="form-submit" data-skform="hiddenForm" data-skbuttonvalue="DONE"></button>
```

```js
document.getElementById('result').value = JSON.stringify(data);
document.getElementById('dvSubmit').click();
```

Add `result` to the node's Output Fields List so later nodes can use it. Inputs created by script work too, provided they're inside the form and have an `id`. ✅

### Set a field from JavaScript

`el.value = 'x'` is fine if you submit **immediately**. Otherwise React doesn't know about it, and a field in `formFieldsList` reverts on the next render. Tell React: ✅

```js
function setField(el, value) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
  const type = el.tagName === 'SELECT' ? 'change' : 'input';
  el.dispatchEvent(new Event(type, { bubbles: true }));
}
```

This also updates `{{field}}` and `data-skrequiredinputs`. For checkboxes, call `el.click()`. Avoid calling React's private `__reactEventHandlers$…` property instead: it's renamed in React 17.

### React when a component finishes

`skrisk` puts its result in state, so the template can render it and a `MutationObserver` can respond. The live rendering is ✅:

```html
<output id="risk" style="display:none">{{skjson riskPayload}}</output>
```

```js
new MutationObserver(() => document.getElementById('continueButton').click())
  .observe(document.getElementById('risk'), { childList: true, characterData: true, subtree: true });
```

---

## 7. Buttons, forms and what gets submitted

`form-submit`, `next-event`, unrecognised types and `data-skrequiredinputs` are ✅. The other button types and `data-skskipvalidation` weren't part of the test. 💭

| `data-skbuttontype` | Sends |
|---|---|
| `form-submit` | `buttonValue` + every field in `data-skform` + component data (risk, camera, files) |
| `next-event`, or no type | `buttonValue` + component data. **No form fields** |
| `back-to-previous` | Same payload as `next-event` |
| `change-view` | Nothing. Switches to view `data-skviewindex` in the browser |
| `otp`, `mfa-reset`, and vendor types such as `transunion` | Special-purpose, used with the matching component |
| an unrecognised value | Nothing at all, silently |

Useful extras: `data-skrequiredinputs="a, b"` keeps the button disabled until those fields have values. `data-skskipvalidation="true"` bypasses validation rules, for Cancel or Register buttons.

**Rules for `form-submit`** ✅

- Fields are read by **`id`**. A field with only a `name` is dropped.
- Radios are sent under their **`name`**, but still need an `id`.
- A ticked checkbox sends `true` and its `value` is ignored. An **unticked checkbox sends nothing**, so test for "is empty" rather than `false`.
- Each field must be in the Output Fields List before later nodes can select it. 👁

---

## 8. Auto-advance and polling

**Continue with no user action.** Useful after loading a script, or to give the browser a turn in a long loop. 👁

```html
<div class="d-none" data-skcomponent="skpolling" data-skpollInterval="10"
     data-skpollRetries="1" data-skpollChallengeStatus="false"></div>
```

**Show progress while polling.** 👁 Wrap `fetch` to read the player's own polling responses, while another branch calls *Update Challenge* with new status text:

```js
if (!window.__pollHook) {          // guard: wrap once, not once per node
  window.__pollHook = true;
  const original = window.fetch;
  window.fetch = function () {
    const p = original.apply(this, arguments);
    p.then(r => r.clone().json()).then(d => {
      const el = document.getElementById('challengeStatus');
      if (el && d.isChallengeComplete === false && d.status) el.textContent = d.status;
    }).catch(() => {});
    return p;
  };
}
```

**Send data through a challenge.** 👁 Put `JSON.stringify(state)` in the challenge status and parse it on the other side. Set claims on *Update Challenge*; claims set on *Create Challenge* were lost.

**Talk to the host page.** 👁 In widget mode the flow shares a window with your app, so `window.postMessage({ source: 'DaVinci', payload }, window.location.origin)` reaches its listeners. Avoid `"*"` as the target origin.

---

## 9. Debugging

| Do this | To get |
|---|---|
| `{{log this}}` | Everything in the current scope, in the browser console ✅ |
| `{{log "users" users level="warn"}}` | A labelled value at a chosen level. `level="debug"` is hidden by default ✅ |
| `<pre>{{skjson users}}</pre>` | Formatted JSON on the page. The player indents any `<pre>` that holds valid JSON ✅ |
| `<pre>{{history}}</pre>` | What the flow has executed so far 👁 |
| `<pre>{{local}}</pre>` | Every node's output so far 👁 |

**Show debug output only when the flow's log level is Debug (3)**, combining several tricks:

```handlebars
{{#ifEquals '}}{{settings.logLevel}}' '}}3'}}
  <details><summary>Inputs</summary><pre>{{skjson users}}</pre></details>
{{/ifEquals}}
```

Hiding with CSS isn't enough: `{{local}}` can contain tokens and personal data, and it has already reached the browser. The same is true of the example above if you put `{{local}}` inside it, because the server fills it in before the browser evaluates the condition. **Remove `{{local}}` and `{{history}}` before going live.**

| Symptom | Likely cause |
|---|---|
| Blank page, `Parse error` in the console | Unclosed block, or `}}}` where a CSS brace follows a value |
| `The partial x could not be found` | Partial defined in a different field or node |
| `[object Object]` | Use `{{skjson x}}` |
| Component HTML shown as text | `{{skcomponent}}` instead of `[[[skcomponent]]]` |
| Button does nothing | Misspelt `data-skbuttontype`, failed validation, or unmet `data-skrequiredinputs` |

---

## 10. Gotchas

All ✅.

| Gotcha | Detail and fix |
|---|---|
| **Falsy inputs vanish** | Top-level `0`, `false` and `""` never reach the template, so `{{#ifEquals flag false}}` never matches. Use `{{#if}}`/`{{else}}`, or wrap them: `{{data.count}}` prints `0` |
| **`"false"` is true** | Any non-empty string passes `{{#if}}`. Use `{{#ifEquals flag "false"}}` |
| **`ifEquals` is strict** | `3` doesn't equal `"3"`. Match the schema type: `{{#ifEquals n 3}}` or `{{#ifEquals s "3"}}` |
| **HTML comments still run** | Handlebars inside `<!-- -->` executes. Use `{{!-- --}}` |
| **Generic input names collide** | Inputs are flattened into one scope along with their metadata. Avoid `value`, `type`, `id`, `displayName` and `constructType` as names |
| **Validation errors overwrite the field** | After a failed check, `{{email}}` holds the error text, not the address |
| **Same node twice, script runs once** | Looping straight back to the same node re-renders it with new inputs, but **doesn't re-run the script** and keeps typed values |
| **Global listeners pile up** | Listeners on `document` outlive the node. Guard with a `window` flag |
| **Rapid clicks are swallowed** | All `skbutton`s share a 500 ms debounce. A scripted `.click()` soon after another is ignored |
| **The sanitizer removes things** | `onclick=`, `javascript:` links, `<iframe>`, `<script>`, custom elements and a leading `<style>`. `data-*`, `target`, inline `style` and SVG survive |

---

## 11. Security

- **Anything in the template is public.** Every value the server substitutes reaches the browser, even inside a hidden element or a false `{{#if}}`.
- **Keep secrets out of variables that pages can reference.** Treat permission to edit flows as sensitive access.
- **Never put user-controlled text in a script unescaped.** `const n = '{{{name}}}'` lets a value like `';alert(1);'` run as code. `{{{skjson name}}}` doesn't. ✅ Direct `{{local.…}}` paths in scripts carry the same risk when the value came from a user. 💭
- **`{{{ }}}` in HTML is sanitized**, so scripts are stripped, but injected markup such as a fake login form isn't. Keep it for HTML you wrote. ✅
- **Browser checks are only for convenience.** Hidden sections, `disabled` buttons and validation rules can all be bypassed. Check again in the flow.

---

## 12. Examples

| Folder | Shows |
|---|---|
| [`01-live-form`](examples/01-live-form/) | Fields as live template variables, two pages in one node |
| [`02-generated-form`](examples/02-generated-form/) | Form built from the Output Fields list |
| [`03-item-buttons`](examples/03-item-buttons/) | One `skbutton` per array item |
| [`04-consent-matrix`](examples/04-consent-matrix/) | Partials with parameters, nested `lookup` |
| [`05-tree`](examples/05-tree/) | Recursive partial |
| [`06-i18n`](examples/06-i18n/) | Instant language switching with a fallback |
| [`07-data-to-script`](examples/07-data-to-script/) | Passing data to JavaScript safely |
| [`08-submit-from-js`](examples/08-submit-from-js/) | Hidden form, programmatic submit |
| [`09-set-field`](examples/09-set-field/) | Setting a React-controlled field from a script |
| [`10-awkward-paths`](examples/10-awkward-paths/) | Dotted keys, array items, object loops |
| [`11-debug-panel`](examples/11-debug-panel/) | Logging, pretty-printed JSON, log-level check |
| [`12-auto-advance`](examples/12-auto-advance/) | Page that continues by itself |
| [`13-api-select-and-post`](examples/13-api-select-and-post/) | Whole flow: call an API, show results as cards or a dropdown, POST the selection |
