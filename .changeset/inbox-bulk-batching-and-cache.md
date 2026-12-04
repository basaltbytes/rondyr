---
"rondyr": patch
---

Batch bulk review and deletion requests on the Worker (`POST /submission-reviews` and `POST /submission-deletions`), automatically load the next page when a decision or deletion empties all loaded pages while more messages remain, drop stale cached destination folders (such as Archived or Accepted) after moving messages so they appear without refreshing, and stop the unread indicator dot from blocking clicks on a row's selection checkbox.
