# DaVinci HTML Template Cheatsheet

Tips and lesser-known behaviour for **PingOne DaVinci** Custom HTML Template nodes.

The short version: the HTML field is a [Handlebars](https://handlebarsjs.com/guide/) template that re-renders in the browser whenever component state changes. So this works with no JavaScript:

```handlebars
<input type="checkbox" id="business"> <label for="business">Business account</label>
{{#if business}}<input id="company" placeholder="Company name">{{/if}}
```

- **[CHEATSHEET.md](CHEATSHEET.md)**: how rendering works, Handlebars reference, recipes, gotchas, debugging and security
- **[examples/](examples/)**: twelve small templates to paste into a node, plus one end-to-end flow recipe

Most client-side behaviour was tested with the June 2022 version of the standard flow player. The cheatsheet marks what was tested, what was seen in working flows and what is unconfirmed. Check anything important in your own environment.

Unofficial. Not affiliated with, endorsed by or supported by Ping Identity. PingOne and DaVinci are trademarks of Ping Identity.
