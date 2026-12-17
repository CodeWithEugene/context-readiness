# Brand

The Context Readiness logo and the rules the app and the demo film follow.

## Logo

`logo.svg` is the master. `logo-144.png` is the Marketplace size, `logo-512.png` and `logo-1024.png` are for video and the listing. The same file is the issue panel and Rovo agent icon at `server/src/icons/logo.svg`.

The mark is a ring of context nodes around a solid check. It reads as everything connected to an issue, verified. It sits on a solid Atlassian blue tile, `#1868DB`, with white and no gradient.

`concepts/` keeps the two concepts that were not chosen, a graph tick and a readiness gauge.

## Colour and type

| Use | Value |
| --- | --- |
| Brand blue, backgrounds and accents | `#1868DB` |
| Background | White `#FFFFFF` or brand blue, never a gradient or a mix |
| Text on white | `#172B4D`, secondary `#505F79` |
| Accent text on blue | `#CFE1FD` |
| Type | Atlassian Sans, Atlassian Mono for code |

The product UI uses Atlassian Design System components through UI Kit, so it already follows these tokens.

## Name

The product is Context Readiness, listed on the Marketplace as Context Readiness for Jira. The Marketplace rejects any app name containing Compass, an Atlassian product. See `docs/decisions/0003-rename-to-context-readiness.md`.
