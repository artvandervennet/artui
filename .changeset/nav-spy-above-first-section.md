---
"@artui/registry": patch
---

Nav: with `spy`, no link is current while the reader is above the first section. The link of the last section read used to stay marked after scrolling back to the top of the page, into a hero for example. `artui-current-change` fires with `link: null` when that happens.
