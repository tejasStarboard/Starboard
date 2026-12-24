# spotrates-extension

Starboard Spot Rates Chrome extension in [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard). This client sits outside Module Federation.

Quote-first side panel for Maersk, MSC, Hapag-Lloyd, ONE, and OOCL. The forwarder signs in on each carrier site, including 2FA. Spot Rates reuses that local Chrome session and never copies cookies out of the browser.

Start the extension and geodata-svc:

```bash
pnpm dev:spotrates
```

Origin and destination search Starboard geodata-svc on `http://127.0.0.1:5311`.

Then in Chrome, open `chrome://extensions`, enable Developer mode, and load unpacked from `projects/starboard/product/spotrates-extension/dist`.

Build a production bundle with:

```bash
pnpm --filter @workspace/spotrates-extension build
```
