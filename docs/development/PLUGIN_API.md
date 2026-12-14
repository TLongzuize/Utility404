# Restricted API 1

The only public types are Definition, Bundle, Operation and Localized in sdk/index.ts. Call validate on untrusted JSON data, pack on a definition, inspect on a serialized bundle and transform on a validated definition and explicit string. The executable host, worker, browser services and storage are private. Host API 1 accepts schema 1 only. Unknown fields and capability changes fail closed.

| Operation | Exact behavior |
| --- | --- |
| trim | Remove surrounding JavaScript whitespace |
| text.nfc | Normalize Unicode to NFC |
| lines.nonempty | Drop whitespace-only lines, keep spacing on other lines |
| lines.unique | Keep first occurrence of each exact line |
| lines.sort | Sort strings in UTF-16 code unit order |
| lines.number | Prefix each line with its 1-based number and a dot |
| json.stringifyLines | Encode a JSON array of strings |
| percent.fraction | Divide one decimal percentage, optionally ending in %, by 100 using JavaScript Number |

Line operations read CR, LF and CRLF, and join with LF. The calculator uses floating point with range and precision limits. Avoid using it for financial records. A result is a plain string, never HTML. Errors carry plugin.* keys in src/app/locales.ts. The host can stop a job, close the worker, revoke access and discard stale results. It supplies no port or token to the package. To add an operation change the trusted SDK and worker tests through code review before advertising it.
