# mask-pii

Mask personal data in strings, logs and JSON before it ends up somewhere it shouldn't: log files, error trackers, analytics, screenshots shared in a group chat.

Built with Indian apps in mind, so it knows about Aadhaar, PAN, UPI IDs and +91 mobile numbers as well as emails and card numbers. No dependencies.

```
before: Student 9876543210 paid via shop99@okaxis, card 4111 1111 1111 1111
after:  Student ********10 paid via s***@okaxis, card **** **** **** 1111
```

## Install

```bash
npm install mask-pii
```

## Usage

```js
import { maskText, maskObject, findPii } from "mask-pii";

maskText("Contact rahul@example.com or 98765 43210");
// "Contact r***@example.com or ***** ***10"

maskObject({
  email: "neha@example.org",
  password: "hunter2",
  headers: { authorization: "Bearer abc" },
});
// { email: "n***@example.org", password: "[REDACTED]", headers: { authorization: "[REDACTED]" } }

findPii("PAN ABCPE1234F");
// [{ type: "pan", value: "ABCPE1234F", start: 4, end: 14 }]
```

A typical place to put it is your logger:

```js
const log = (msg, data) => console.log(maskText(msg), maskObject(data));
```

## What it catches

| Type | Example | Masked |
| --- | --- | --- |
| email | `rahul.k@example.com` | `r***@example.com` |
| upi | `shop99@okaxis` | `s***@okaxis` |
| card | `4111 1111 1111 1111` | `**** **** **** 1111` |
| aadhaar | `2345 6789 0124` | `**** **** 0124` |
| pan | `ABCPE1234F` | `******234F` |
| phone | `+91 98765 43210` | `+** ***** ***10` |

Card numbers are only masked if they pass the Luhn check and Aadhaar numbers only if they pass Verhoeff, so order IDs and other long numbers are left alone.

`maskObject` also replaces any value whose key looks like a secret (`password`, `token`, `apiKey`, `authorization`, `cookie`, `otp`, `cvv`…) with `[REDACTED]`. It never changes the object you pass in, and it copes with circular references.

## Options

```js
maskText(text, { char: "X" });                  // XXXX XXXX 0124
maskText(text, { only: ["email", "phone"] });   // only these types
maskObject(obj, { secretKeys: /pass|token/i, redacted: "<hidden>" });
```

## CLI

```bash
npx mask-pii server.log > server.masked.log
cat export.csv | npx mask-pii
npx mask-pii fixtures/users.json --check   # lists what it found, exits 1 if anything
```

`--check` is handy in CI to stop real phone numbers or emails getting committed into test fixtures.

## Limits

This is pattern matching, not magic. It won't catch names or addresses, and it can miss numbers written in odd formats. Use it as a safety net, not as the only thing between your users' data and the outside world.

## License

MIT
