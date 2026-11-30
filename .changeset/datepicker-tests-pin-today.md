---
"@artui/registry": patch
---

Make the Datepicker's tests pass in any month. Two of them looked for a day in May 2026 in a calendar that opens on today's month, so they failed from June on. The tests now take 20 May 2026 for today; the component is unchanged.
