import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Archive, Download, Loader2, Mail, MailOpen, RefreshCw, Search, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { minSearchLength } from "@rondyr/contracts/inbox";
import { allows } from "@rondyr/organizations/member-role";

import { ReasonLabel } from "~/components/reason-label";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { emojiOf, FormEmoji } from "~/components/form-emoji";
import { ReadFailure } from "~/components/read-failure";
import { Input } from "~/components/ui/input";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { Skeleton } from "~/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import type { ManagedForm } from "~/lib/api/forms";
import {
  exportAddress,
  messageCountsQuery,
  messageListQuery,
  readStateMutation,
  refreshMessages,
  reviewMessageMutation,
  type InboxEntry,
} from "~/lib/api/messages";
import type { Organization } from "~/lib/api/organizations";
import { countsOfForm, formsOfFolder, totalOf, type FolderForm } from "~/lib/folder-counts";
import { useFormats } from "~/lib/i18n";
import {
  messagesSearch,
  searchTransition,
  type Folder,
  type MessagesSearch,
} from "~/lib/messages-search";

import { excerptOf, listDay, senderOf, subjectOf } from "./message-preview.ts";
import {
  SelectionBar,
  SelectionMark,
  SelectionNotice,
  type SelectionOutcome,
} from "./message-selection.tsx";
import { noSelection, selectAll, toggleSelection } from "./selection.ts";

interface MessageRowProps {
  readonly organizationId: Organization["id"];
  readonly submission: InboxEntry;
  /** The search params of the list, which the address of the open message keeps. */
  readonly search: MessagesSearch;
  /** The form of the message, when its emoji tells it apart from the other forms. */
  readonly form: ManagedForm | undefined;
  readonly active: boolean;
  /** The status is shown where a folder mixes several of them. */
  readonly showStatus: boolean;
  readonly now: number;
  readonly selected: boolean;
  /** A message of the list is selected, so every row shows its checkbox. */
  readonly selecting: boolean;
  /** Selects the message or unselects it; with `range`, selects up to it. */
  readonly onSelect: (range: boolean) => void;
  readonly onRead: (read: boolean) => void;
  /** Archives the message from the list, or null where it cannot be. */
  readonly onArchive: (() => void) | null;
}

interface RowActionProps {
  readonly label: string;
  readonly onClick: () => void;
  readonly children: ReactNode;
}

/**
 * A shortcut on a row, for a pointer. The keyboard reaches the same action through the
 * checkbox of the row and the bar of the selection, so the list keeps two stops a row.
 */
function RowAction({ label, onClick, children }: RowActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            tabIndex={-1}
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * A message of the list: its checkbox, then a link to its address, with the list beside
 * it. The gutter holds the dot of an unread message, and the pointer or the keyboard
 * turns it into the checkbox. A read message is dimmer; its weight does not change.
 */
function MessageRow({
  organizationId,
  submission,
  search,
  form,
  active,
  showStatus,
  now,
  selected,
  selecting,
  onSelect,
  onRead,
  onArchive,
}: MessageRowProps) {
  const { t } = useTranslation();
  const format = useFormats();
  const sender = senderOf(submission.preview);
  const subject = subjectOf(submission.preview);
  const day = listDay(submission.receivedAt, now);
  const senderLabel = sender.label ?? t("inbox.unknownSender");
  const unread = !submission.read;
  return (
    <li
      className={cn(
        "group relative flex border-l-3 hairline-b transition-colors duration-150 ease-out",
        selected
          ? "border-l-transparent bg-primary/15"
          : active
            ? "border-l-primary bg-primary/10"
            : "border-l-transparent hover:bg-muted",
      )}
    >
      <span className="relative flex w-10 shrink-0 justify-center pt-3.5">
        {unread && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-4.75 left-1/2 size-2 -translate-x-1/2 rounded-full bg-primary transition-opacity duration-150 ease-out group-has-focus-visible:opacity-0 group-hover:opacity-0 pointer-coarse:hidden",
              selecting && "opacity-0",
            )}
          />
        )}
        <SelectionMark
          checked={selected}
          className={cn(
            "group-has-focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100",
            !selecting && "opacity-0",
          )}
        />
        {/* The checkbox itself takes the click, over the whole gutter, so Shift reaches it. */}
        <input
          type="checkbox"
          checked={selected}
          aria-label={t("inbox.list.selection.select", { sender: senderLabel })}
          className="absolute inset-0 size-full cursor-pointer appearance-none"
          onChange={({ nativeEvent }) =>
            onSelect("shiftKey" in nativeEvent && nativeEvent.shiftKey === true)
          }
        />
      </span>
      <Link
        to="/o/$organizationId/messages/$submissionId"
        params={{ organizationId, submissionId: submission.submissionId }}
        search={search}
        aria-current={active ? "true" : undefined}
        className="flex min-w-0 flex-1 gap-3 py-3 pr-4 text-start"
        onClick={(event) => {
          // Shift extends the selection, as it does on a checkbox.
          if (!event.shiftKey) return;
          event.preventDefault();
          onSelect(true);
        }}
      >
        {form !== undefined && (
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-lg leading-none"
          >
            {emojiOf(form)}
          </span>
        )}
        <span className="grid min-w-0 flex-1 grid-cols-1 gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span
              className={cn(
                "flex min-w-0 items-baseline gap-1.5 text-sm font-medium",
                !unread && "text-muted-foreground",
              )}
            >
              {unread && (
                <>
                  <span className="sr-only">{t("inbox.list.unread")}</span>
                  {/* Under a finger the gutter always shows the checkbox. */}
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 self-center rounded-full bg-primary pointer-fine:hidden"
                  />
                </>
              )}
              <span className="truncate">{senderLabel}</span>
            </span>
            <time
              dateTime={new Date(submission.receivedAt).toISOString()}
              aria-label={format.longDateTime(submission.receivedAt)}
              className="shrink-0 text-xs text-muted-foreground tabular-nums transition-opacity duration-150 ease-out pointer-fine:group-has-focus-visible:opacity-0 pointer-fine:group-hover:opacity-0"
            >
              {day === "today" && format.timeOfDay(submission.receivedAt)}
              {day === "yesterday" && t("inbox.list.yesterday")}
              {day === "earlier" && format.dayOfYear(submission.receivedAt)}
            </time>
          </span>
          <span
            className={cn(
              "line-clamp-2 text-sm wrap-anywhere",
              unread ? "text-foreground/85" : "text-muted-foreground/75",
            )}
          >
            {subject !== null && (
              <span className={unread ? "text-foreground" : "text-muted-foreground"}>
                {subject} ·{" "}
              </span>
            )}
            {excerptOf(submission.preview)}
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {submission.reason !== null && (
              <ReasonLabel
                reason={submission.reason}
                className="shrink-0 font-medium text-warning"
              />
            )}
            {showStatus && submission.reason === null && (
              <span className="shrink-0">{t(`inbox.statuses.${submission.status}`)}</span>
            )}
            {submission.label === "off-topic" && (
              <ReasonLabel reason="off-topic" className="shrink-0" />
            )}
            <span className="truncate">{submission.formName}</span>
          </span>
        </span>
      </Link>
      <span className="absolute top-1.5 right-2 flex opacity-0 transition-opacity duration-150 ease-out group-has-focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:hidden">
        <RowAction
          label={t(unread ? "inbox.list.selection.markRead" : "inbox.list.selection.markUnread")}
          onClick={() => onRead(unread)}
        >
          {unread ? (
            <MailOpen aria-hidden="true" className="size-4" />
          ) : (
            <Mail aria-hidden="true" className="size-4" />
          )}
        </RowAction>
        {onArchive !== null && (
          <RowAction label={t("inbox.reader.archive")} onClick={onArchive}>
            <Archive aria-hidden="true" className="size-4" />
          </RowAction>
        )}
      </span>
    </li>
  );
}

interface MessageListProps {
  readonly organization: Organization;
  /** The folder, the form and the text of the list, from its address. */
  readonly search: MessagesSearch;
  /** The ID of the open message, if any. A narrow screen then hides the list. */
  readonly openId: string | null;
  /** Narrow the list to the messages of a form, or show those of every form again with null. */
  readonly onForm: (form: ManagedForm["publicId"] | null) => void;
  /** Narrow the list to the messages that contain a text, or show them all again with null. */
  readonly onSearch: (search: string | null, replace?: boolean) => void;
  /** Closes the reader: its message left the list. */
  readonly onClose: () => void;
}

/** Delay before live typing triggers a search request. */
const searchDebounceMs = 250;

const skeletonRows = [0, 1, 2, 3, 4, 5] as const;

function MessageListSkeleton({
  label,
  showEmoji,
}: {
  readonly label: string;
  readonly showEmoji: boolean;
}) {
  return (
    <div>
      <output className="sr-only">{label}</output>
      <ul aria-hidden="true" className="divide-y divide-border">
        {skeletonRows.map((row) => (
          <li key={row} className="flex gap-3 py-3 pr-4 pl-10.75">
            {showEmoji && <Skeleton className="mt-0.5 size-8 shrink-0" />}
            <div className="grid min-w-0 flex-1 gap-2">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-10" />
              </div>
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SearchBarProps {
  readonly search: string | null;
  readonly fetching: boolean;
  readonly resultCount: number | null;
  readonly hasMoreResults: boolean;
  readonly fromCache: boolean;
  /** The bar of the selection takes the place of the field. */
  readonly hidden: boolean;
  readonly onSearch: (search: string | null, replace?: boolean) => void;
}

function SearchBar({
  search,
  fetching,
  resultCount,
  hasMoreResults,
  fromCache,
  hidden,
  onSearch,
}: SearchBarProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(search ?? "");
  const [syncedSearch, setSyncedSearch] = useState(search);
  const [submittedTooShort, setSubmittedTooShort] = useState(false);
  const [pendingQuery, setPendingQuery] = useState<{
    readonly value: string | null;
    readonly replace: boolean;
  } | null>(null);

  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setText(search ?? "");
    setSubmittedTooShort(false);
    setPendingQuery(null);
  }

  // oxlint-disable-next-line rondyr/no-unreasoned-effect -- schedules and cancels the window.setTimeout debounce timer for live search
  useEffect(() => {
    if (pendingQuery === null) return;
    const timer = window.setTimeout(() => {
      setPendingQuery(null);
      setSyncedSearch(pendingQuery.value);
      onSearch(pendingQuery.value, pendingQuery.replace);
    }, searchDebounceMs);
    return () => window.clearTimeout(timer);
  }, [pendingQuery, onSearch]);

  function applySearch(next: string | null, replace: boolean) {
    setPendingQuery(null);
    setSyncedSearch(next);
    onSearch(next, replace);
  }

  function handleChange(value: string) {
    setText(value);
    setSubmittedTooShort(false);
    const transition = searchTransition(value, search);
    if (transition.action === "unchanged") {
      setPendingQuery(null);
      return;
    }
    if (transition.action === "clear") {
      applySearch(null, true);
      return;
    }
    if (transition.action === "too-short") {
      setPendingQuery(transition.clearActive ? { value: null, replace: true } : null);
      return;
    }
    setPendingQuery({ value: transition.query, replace: search !== null });
  }

  const trimmedLength = text.trim().length;
  const typingTooShort = trimmedLength > 0 && trimmedLength < minSearchLength;
  const busy = pendingQuery !== null || (fetching && search !== null);

  return (
    <search
      inert={hidden}
      className={cn("px-3 py-2 transition-opacity duration-150 ease-out", hidden && "opacity-0")}
    >
      <form
        className="grid gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          setPendingQuery(null);
          const trimmed = text.trim();
          if (trimmed === "") {
            setSubmittedTooShort(false);
            if (search !== null) applySearch(null, false);
            return;
          }
          if (trimmed.length < minSearchLength) {
            setSubmittedTooShort(true);
            return;
          }
          setSubmittedTooShort(false);
          if (trimmed !== search) applySearch(trimmed, false);
        }}
      >
        <div className="flex items-center gap-1.5">
          {busy ? (
            <Loader2
              aria-hidden="true"
              className="size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
            />
          ) : (
            <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          )}
          <Input
            type="search"
            aria-label={t("inbox.list.search.label")}
            placeholder={t("inbox.list.search.placeholder")}
            value={text}
            maxLength={100}
            onChange={(event) => handleChange(event.currentTarget.value)}
            aria-invalid={submittedTooShort || undefined}
          />
          {(text !== "" || search !== null) && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("inbox.list.search.clear")}
              onClick={() => {
                setPendingQuery(null);
                setText("");
                setSubmittedTooShort(false);
                if (search !== null) applySearch(null, false);
              }}
            >
              <X aria-hidden="true" className="size-4" />
            </Button>
          )}
        </div>
        {submittedTooShort && (
          <p role="alert" className="text-xs text-destructive">
            {t("inbox.list.search.tooShort", { count: minSearchLength })}
          </p>
        )}
        {!submittedTooShort && typingTooShort && (
          <p className="text-xs text-muted-foreground">
            {t("inbox.list.search.tooShort", { count: minSearchLength })}
          </p>
        )}
        {!submittedTooShort && !typingTooShort && busy && (
          <output className="text-xs text-muted-foreground">
            {t("inbox.list.search.searching")}
          </output>
        )}
        {!submittedTooShort &&
          !typingTooShort &&
          !busy &&
          search !== null &&
          resultCount !== null &&
          resultCount > 0 && (
            <output className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              <span>
                {hasMoreResults
                  ? t("inbox.list.search.resultsMore", { count: resultCount })
                  : t("inbox.list.search.results", { count: resultCount })}
              </span>
              {fromCache && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{t("inbox.list.search.cached")}</span>
                </>
              )}
            </output>
          )}
      </form>
    </search>
  );
}

/** A choice of the row of forms. The chosen one has the surface of a current page. */
function chip(active: boolean) {
  return cn(
    "flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-150 ease-out pointer-coarse:h-11",
    active
      ? "border-border bg-primary text-primary-foreground"
      : "border-transparent bg-muted text-muted-foreground hover:text-foreground",
  );
}

interface FormChipsProps {
  readonly forms: readonly FolderForm[];
  readonly form: ManagedForm["publicId"] | null;
  readonly onForm: (form: ManagedForm["publicId"] | null) => void;
  readonly onPrefetchForm: (form: ManagedForm["publicId"] | null) => void;
}

/** The forms of the folder, an emoji, a name and a count each. One of them narrows the list. */
function FormChips({ forms, form, onForm, onPrefetchForm }: FormChipsProps) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("inbox.list.forms.label")}
      className="flex shrink-0 gap-1.5 overflow-x-auto hairline-b px-3 py-2"
    >
      <button
        type="button"
        aria-pressed={form === null}
        className={chip(form === null)}
        onMouseEnter={() => onPrefetchForm(null)}
        onFocus={() => onPrefetchForm(null)}
        onClick={() => onForm(null)}
      >
        {t("inbox.list.forms.all")}
      </button>
      {forms.map(({ form: part, total }) => (
        <button
          key={part.publicId}
          type="button"
          aria-pressed={part.publicId === form}
          className={chip(part.publicId === form)}
          onMouseEnter={() => onPrefetchForm(part.publicId)}
          onFocus={() => onPrefetchForm(part.publicId)}
          onClick={() => onForm(part.publicId)}
        >
          <FormEmoji form={part} className="text-sm" />
          <span className="max-w-32 truncate">{part.name}</span>
          <span className="tabular-nums opacity-70">{total}</span>
        </button>
      ))}
    </nav>
  );
}

interface ExportMenuProps {
  /** The addresses that download the list as it is filtered on screen. */
  readonly exports: { readonly csv: string; readonly jsonl: string };
}

/** Downloads the list on screen. The menu says what each format holds, and the limit. */
function ExportMenu({ exports }: ExportMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={t("inbox.list.export.label")} />}
      >
        <Download aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("inbox.list.export.label")}</DropdownMenuLabel>
          <DropdownMenuLinkItem href={exports.csv} download>
            <span className="grid gap-0.5">
              <span className="font-medium">{t("inbox.list.export.csv")}</span>
              <span className="text-xs text-pretty text-muted-foreground">
                {t("inbox.list.export.csvAbout")}
              </span>
            </span>
          </DropdownMenuLinkItem>
          <DropdownMenuLinkItem href={exports.jsonl} download>
            <span className="grid gap-0.5">
              <span className="font-medium">{t("inbox.list.export.jsonl")}</span>
              <span className="text-xs text-pretty text-muted-foreground">
                {t("inbox.list.export.jsonlAbout")}
              </span>
            </span>
          </DropdownMenuLinkItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs text-pretty text-muted-foreground">
          {t("inbox.list.export.limit")}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** How long a notice without a failure stays. */
const noticeMs = 6000;

export function MessageList({
  organization,
  search,
  openId,
  onForm,
  onSearch,
  onClose,
}: MessageListProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const readState = useMutation(readStateMutation(organization.id));
  const review = useMutation(reviewMessageMutation(organization.id));
  const [selection, setSelection] = useState(noSelection);
  const [notice, setNotice] = useState<SelectionOutcome | null>(null);
  const list = useInfiniteQuery(messageListQuery(organization.id, search));
  const { data: counts } = useQuery(messageCountsQuery(organization.id));
  const [cachedSearch, setCachedSearch] = useState<string | null>(null);
  const folder: Folder = search.folder;
  const form = search.form ?? null;
  const searchText = search.q ?? null;
  const { forms } = organization;
  // A failed read shows why in place of the list it read before; a failed next page keeps it.
  const failed = list.isError && !list.isFetchNextPageError;
  const entries = failed ? null : (list.data?.pages.flatMap((page) => page.entries) ?? null);
  const inFolder = counts === undefined ? null : totalOf(counts, folder);
  const inForm =
    counts === undefined || form === null ? inFolder : totalOf(countsOfForm(counts, form), folder);
  // The counts know nothing of a search.
  const total = searchText === null ? inForm : null;
  const elsewhere = inFolder === null || total === null ? null : inFolder - total;
  const folderForms = counts === undefined ? [] : formsOfFolder(forms, counts, folder, form);
  const formName = forms.find(({ publicId }) => publicId === form)?.name ?? null;
  const refreshing = list.isFetching && !list.isPending && !list.isFetchingNextPage;
  const fromCache =
    searchText !== null &&
    cachedSearch === searchText &&
    !list.isFetching &&
    !list.isPlaceholderData;
  const exports = allows(organization.role, "export-submissions")
    ? {
        csv: exportAddress(organization.id, "csv", search),
        jsonl: exportAddress(organization.id, "jsonl", search),
      }
    : null;
  // With one form, nothing tells the messages apart, so they show no emoji.
  // A selection belongs to the list it was made in.
  const listed = `${folder} ${form ?? ""} ${searchText ?? ""}`;
  const [selectionOf, setSelectionOf] = useState(listed);
  if (selectionOf !== listed) {
    setSelectionOf(listed);
    setSelection(noSelection);
  }
  const order = entries?.map(({ submissionId }) => submissionId) ?? [];
  // A message that left the list leaves the selection.
  const selected = entries?.filter(({ submissionId }) => selection.ids.has(submissionId)) ?? [];
  const selecting = selected.length > 0;
  const mayArchive = allows(organization.role, "review-submissions");

  // oxlint-disable-next-line rondyr/no-unreasoned-effect -- schedules and cancels the window.setTimeout that hides the notice of a finished action
  useEffect(() => {
    // A failure stays until the member closes it.
    if (notice === null || notice.failed > 0) return;
    const timer = window.setTimeout(() => setNotice(null), noticeMs);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // oxlint-disable-next-line rondyr/no-unreasoned-effect -- listens to the keyboard of the document while a selection exists, so Escape leaves it wherever the focus is
  useEffect(() => {
    if (!selecting) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Escape closes an open dialog or menu first, and the selection on the next press.
      if (document.querySelector("[role=alertdialog], [role=dialog], [role=menu]") !== null) return;
      setSelection(noSelection);
    }
    // While it captures, so a tooltip that closes on Escape cannot keep the key for itself.
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [selecting]);

  /** The messages of an action left the selection; the reader closes if it showed one that left. */
  function handleDone(outcome: SelectionOutcome) {
    setSelection(noSelection);
    setNotice(outcome);
    const left = outcome.action === "deleted" || folder !== "all";
    if (left && openId !== null && outcome.submissionIds.includes(openId)) onClose();
  }

  function archive(submission: InboxEntry) {
    const submissionIds = [submission.submissionId];
    review.mutate(
      { message: submission, decision: "dismiss" },
      {
        onSuccess: () => handleDone({ action: "archived", done: 1, failed: 0, submissionIds }),
        onError: () => {
          setNotice({ action: "archived", done: 0, failed: 1, submissionIds });
          void refreshMessages(queryClient, organization.id);
        },
      },
    );
  }

  const formOf = (submission: InboxEntry) =>
    forms.length > 1
      ? forms.find(({ publicId }) => publicId === submission.formPublicId)
      : undefined;

  function handleSearch(next: string | null, replace?: boolean) {
    if (next !== null) {
      const target = messageListQuery(organization.id, messagesSearch(folder, form, next));
      const state = queryClient.getQueryState(target.queryKey);
      const isFreshCacheHit =
        state?.data !== undefined &&
        !state.isInvalidated &&
        Date.now() - state.dataUpdatedAt < 30_000;
      setCachedSearch(isFreshCacheHit ? next : null);
    } else {
      setCachedSearch(null);
    }
    onSearch(next, replace);
  }

  return (
    <section
      aria-label={t("inbox.list.label")}
      className={cn(
        "relative flex min-h-0 flex-col bg-background lg:hairline-r",
        openId !== null && "max-lg:hidden",
      )}
    >
      <header className="flex h-14 shrink-0 items-center gap-1 hairline-b px-1">
        <SidebarTrigger />
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold">
          {t(`inbox.folders.${folder}`)}
          {total !== null && (
            <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">
              {total}
            </span>
          )}
        </h1>
        {exports !== null && <ExportMenu exports={exports} />}
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("common.refresh")}
          onClick={() => {
            setCachedSearch(null);
            void refreshMessages(queryClient, organization.id);
          }}
        >
          <RefreshCw
            aria-hidden="true"
            className={cn("size-4", refreshing && "animate-spin motion-reduce:animate-none")}
          />
        </Button>
      </header>
      {folderForms.length > 0 && (
        <FormChips
          forms={folderForms}
          form={form}
          onForm={onForm}
          onPrefetchForm={(next) => {
            if (next === form) return;
            void queryClient
              .infiniteQuery(
                messageListQuery(organization.id, messagesSearch(folder, next, searchText)),
              )
              .catch(() => undefined);
          }}
        />
      )}
      <div className="relative shrink-0 hairline-b">
        <SearchBar
          hidden={selecting}
          search={searchText}
          fetching={list.isFetching && !list.isFetchNextPageError}
          resultCount={entries === null ? null : entries.length}
          hasMoreResults={list.hasNextPage}
          fromCache={fromCache}
          onSearch={handleSearch}
        />
        {/* The bar arrives with a short move and leaves at once, with the selection. */}
        <div
          role="toolbar"
          aria-label={t("inbox.list.selection.label")}
          inert={!selecting}
          className={cn(
            "absolute inset-0 flex items-center gap-1 px-1",
            selecting ? "animate-arrive" : "invisible",
          )}
        >
          <SelectionBar
            organization={organization}
            folder={folder}
            selected={selected}
            more={selected.length < order.length}
            onAll={() => setSelection(selectAll(order))}
            onClear={() => setSelection(noSelection)}
            onDone={handleDone}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 lg:overflow-y-auto">
        {list.isError && (
          <ReadFailure
            className="px-4 py-3"
            cause={list.error}
            title={t("inbox.list.loadFailed")}
            retry={t("common.retry")}
            retrying={list.isFetching}
            onRetry={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
          />
        )}
        {list.isPending && (
          <MessageListSkeleton label={t("inbox.list.loading")} showEmoji={forms.length > 1} />
        )}
        {entries?.length === 0 && !list.hasNextPage && searchText !== null && (
          <div className="grid justify-items-start gap-2 px-4 py-10">
            <h2 className="text-base font-semibold text-balance wrap-anywhere">
              {t("inbox.list.search.empty", { search: searchText })}
            </h2>
            <Button className="mt-2" onClick={() => handleSearch(null, false)}>
              {t("inbox.list.search.showAll")}
            </Button>
          </div>
        )}
        {entries?.length === 0 && !list.hasNextPage && searchText === null && formName !== null && (
          <div className="grid justify-items-start gap-2 px-4 py-10">
            <h2 className="text-base font-semibold text-balance wrap-anywhere">
              {t("inbox.list.form.empty.title", { name: formName })}
            </h2>
            {elsewhere !== null && (
              <p className="max-w-prose text-sm text-pretty text-muted-foreground">
                {t("inbox.list.form.empty.others", { count: elsewhere })}
              </p>
            )}
            <Button className="mt-2" onClick={() => onForm(null)}>
              {t("inbox.list.form.empty.showAll")}
            </Button>
          </div>
        )}
        {entries?.length === 0 && !list.hasNextPage && searchText === null && formName === null && (
          <div className="grid gap-2 px-4 py-10">
            <h2 className="text-base font-semibold text-balance">
              {t(`inbox.list.empty.${folder}.title`)}
            </h2>
            <p className="max-w-prose text-sm text-pretty text-muted-foreground">
              {t(`inbox.list.empty.${folder}.note`)}
            </p>
          </div>
        )}
        {entries !== null && entries.length > 0 && (
          <ul
            className={cn(
              "transition-opacity duration-150",
              list.isPlaceholderData && "opacity-60",
              // Shift and a click would select the text between two rows.
              selecting && "select-none",
            )}
          >
            {entries.map((submission) => (
              <MessageRow
                key={submission.submissionId}
                organizationId={organization.id}
                submission={submission}
                search={search}
                form={formOf(submission)}
                active={submission.submissionId === openId}
                showStatus={folder === "all"}
                now={list.dataUpdatedAt}
                selected={selection.ids.has(submission.submissionId)}
                selecting={selecting}
                onSelect={(range) =>
                  setSelection(toggleSelection(selection, order, submission.submissionId, range))
                }
                onRead={(read) =>
                  readState.mutate({ submissionIds: [submission.submissionId], read })
                }
                onArchive={
                  mayArchive && submission.status === "quarantined"
                    ? () => archive(submission)
                    : null
                }
              />
            ))}
          </ul>
        )}
        {list.hasNextPage && !failed && (
          <div className="p-4">
            <Button disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              {list.isFetchingNextPage ? t("inbox.list.loadingMore") : t("inbox.list.more")}
            </Button>
          </div>
        )}
      </div>
      {notice !== null && <SelectionNotice outcome={notice} onDismiss={() => setNotice(null)} />}
    </section>
  );
}
