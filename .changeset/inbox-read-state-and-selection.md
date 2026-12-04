---
"rondyr": minor
---

Show which messages are unread, and act on several messages at once. A message is unread until a member opens it; the list marks it with a dot and dims the messages already read, for the whole organization. A message can be marked unread again from the reader, from its row or from a selection. The checkbox of a row, or Shift and a click for a range, selects messages: the selection can be accepted, archived, marked read or unread, and deleted after a confirmation. The inbox API returns `read` on every message. The deployment applies one D1 migration, which adds a column to the messages and rebuilds no table; every existing message starts unread.
