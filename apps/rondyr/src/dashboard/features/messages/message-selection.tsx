import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import {
  Archive,
  Check,
  CircleCheck,
  Loader2,
  Mail,
  MailOpen,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { allows } from "@rondyr/organizations/member-role";

import { FormProblem } from "~/components/text-field";
import { Button } from "~/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import {
  deleteMessages,
  readStateMutation,
  reviewMessages,
  type BulkResult,
  type InboxEntry,
} from "~/lib/api/messages";
import type { Organization } from "~/lib/api/organizations";
import type { Folder } from "~/lib/messages-search";

/** What an action did to a selection. */
export interface SelectionOutcome extends Pick<BulkResult, "done" | "failed"> {
  readonly action: "accepted" | "archived" | "deleted";
  /** The messages the action changed. */
  readonly submissionIds: ReadonlyArray<string>;
}

interface SelectionMarkProps {
  readonly checked: boolean;
  readonly className?: string;
}

/** The mark of a row's checkbox. Round, like every control of the theme. */
export function SelectionMark({ checked, className }: SelectionMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 transition duration-150 ease-out",
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-muted-foreground/70",
        className,
      )}
    >
      {checked && <Check className="size-3" strokeWidth={3.5} />}
    </span>
  );
}

interface BarActionProps {
  readonly label: string;
  readonly icon: LucideIcon;
  readonly disabled: boolean;
  readonly onClick: () => void;
}

function BarAction({ label, icon: Icon, disabled, onClick }: BarActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
          />
        }
      >
        <Icon aria-hidden="true" className="size-4" />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

interface BulkDeletionProps {
  readonly count: number;
  readonly disabled: boolean;
  /** Deletes the selection. Gives false when no message could be deleted. */
  readonly onDelete: () => Promise<boolean>;
}

/**
 * Deletes the selected messages for good, after a confirmation in the page that says
 * how many: a deletion has no undo.
 */
function BulkDeletion({ count, disabled, onDelete }: BulkDeletionProps) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [failed, remove, removing] = useActionState(async () => {
    const deleted = await onDelete();
    if (deleted) setConfirming(false);
    return !deleted;
  }, false);
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              ref={trigger}
              variant="ghost"
              size="icon"
              aria-label={t("inbox.list.selection.delete.action")}
              disabled={disabled}
              onClick={() => setConfirming(true)}
            />
          }
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </TooltipTrigger>
        <TooltipContent side="bottom">{t("inbox.list.selection.delete.action")}</TooltipContent>
      </Tooltip>
      <AlertDialog.Root
        open={confirming}
        onOpenChange={(open) => {
          if (!open && !removing) setConfirming(false);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-scrim" />
          <AlertDialog.Popup
            finalFocus={trigger}
            className="fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-sm -translate-1/2 gap-3 rounded-lg border bg-card p-5 text-foreground shadow-popover outline-hidden"
          >
            <AlertDialog.Title className="text-base font-semibold tabular-nums">
              {t("inbox.list.selection.delete.title", { count })}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-sm text-pretty text-muted-foreground">
              {t("inbox.list.selection.delete.description")}
            </AlertDialog.Description>
            <form action={remove} className="grid gap-2">
              <div className="flex flex-wrap justify-end gap-2">
                <AlertDialog.Close disabled={removing} render={<Button variant="ghost" />}>
                  {t("common.cancel")}
                </AlertDialog.Close>
                <Button type="submit" variant="default" disabled={removing}>
                  {removing ? t("inbox.reader.delete.deleting") : t("inbox.reader.delete.confirm")}
                </Button>
              </div>
              <FormProblem>{failed ? t("inbox.list.selection.delete.failed") : null}</FormProblem>
            </form>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}

interface SelectionBarProps {
  readonly organization: Organization;
  readonly folder: Folder;
  /** The selected messages, in the order of the list. */
  readonly selected: ReadonlyArray<InboxEntry>;
  /** Whether the list has messages outside the selection. */
  readonly more: boolean;
  readonly onAll: () => void;
  readonly onClear: () => void;
  /** An action ran: its messages left the selection, and maybe the folder. */
  readonly onDone: (outcome: SelectionOutcome) => void;
}

/**
 * The selection and what can be done to it, in the place of the search field. Accept
 * and Archive apply to the messages that wait for a decision; a folder that has none
 * does not show them. Accepting sends the messages and a deletion is for good, so
 * neither has an undo: the deletion asks first.
 */
export function SelectionBar({
  organization,
  folder,
  selected,
  more,
  onAll,
  onClear,
  onDone,
}: SelectionBarProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const readState = useMutation(readStateMutation(organization.id));
  const [working, setWorking] = useState(false);
  const submissionIds = selected.map(({ submissionId }) => submissionId);
  const waiting = selected.filter(({ status }) => status === "quarantined");
  const someUnread = selected.some(({ read }) => !read);
  const decides =
    allows(organization.role, "review-submissions") &&
    (folder === "quarantined" || folder === "all");

  async function decide(decision: "approve" | "dismiss") {
    setWorking(true);
    const result = await reviewMessages(queryClient, organization.id, waiting, decision);
    setWorking(false);
    onDone({
      done: result.done,
      failed: result.failed,
      action: decision === "approve" ? "accepted" : "archived",
      submissionIds: result.appliedIds,
    });
  }

  async function remove() {
    setWorking(true);
    const result = await deleteMessages(queryClient, organization.id, selected);
    setWorking(false);
    if (result.done === 0) return false;
    onDone({
      done: result.done,
      failed: result.failed,
      action: "deleted",
      submissionIds: result.appliedIds,
    });
    return true;
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("inbox.list.selection.clear")}
              onClick={onClear}
            />
          }
        >
          <X aria-hidden="true" className="size-4" />
        </TooltipTrigger>
        <TooltipContent side="bottom">{t("inbox.list.selection.clear")}</TooltipContent>
      </Tooltip>
      <output className="flex shrink-0 items-center gap-1.5 text-sm font-medium tabular-nums">
        {t("inbox.list.selection.count", { count: selected.length })}
        {working && (
          <Loader2
            aria-label={t("inbox.list.selection.working")}
            className="size-3.5 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        )}
      </output>
      <span className="flex min-w-0 flex-1">
        {more && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("inbox.list.selection.allLabel")}
            disabled={working}
            onClick={onAll}
          >
            {t("inbox.list.selection.all")}
          </Button>
        )}
      </span>
      {decides && (
        <>
          <BarAction
            label={t("inbox.reader.acceptAndSend")}
            icon={CircleCheck}
            disabled={working || waiting.length === 0}
            onClick={() => void decide("approve")}
          />
          <BarAction
            label={t("inbox.reader.archive")}
            icon={Archive}
            disabled={working || waiting.length === 0}
            onClick={() => void decide("dismiss")}
          />
        </>
      )}
      <BarAction
        label={t(someUnread ? "inbox.list.selection.markRead" : "inbox.list.selection.markUnread")}
        icon={someUnread ? MailOpen : Mail}
        disabled={working || selected.length === 0}
        onClick={() => readState.mutate({ submissionIds, read: someUnread })}
      />
      {allows(organization.role, "delete-submissions") && (
        <BulkDeletion
          count={selected.length}
          disabled={working || selected.length === 0}
          onDelete={remove}
        />
      )}
    </>
  );
}

interface SelectionNoticeProps {
  readonly outcome: SelectionOutcome;
  readonly onDismiss: () => void;
}

/** What an action did, at the foot of the list. A message it could not change is an alert. */
export function SelectionNotice({ outcome, onDismiss }: SelectionNoticeProps) {
  const { t } = useTranslation();
  const { action, done, failed } = outcome;
  return (
    <div
      role={failed > 0 ? "alert" : "status"}
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] flex animate-arrive items-center gap-2 rounded-md border bg-popover py-1 pr-1 pl-4 text-sm text-popover-foreground shadow-xs lg:absolute lg:bottom-3"
    >
      <p className="min-w-0 flex-1 text-pretty tabular-nums">
        {done > 0 && t(`inbox.list.selection.${action}`, { count: done })}
        {done > 0 && failed > 0 && " "}
        {failed > 0 && (
          <span className="text-destructive">
            {t("inbox.list.selection.failed", { count: failed })}
          </span>
        )}
      </p>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("inbox.list.selection.dismiss")}
        onClick={onDismiss}
      >
        <X aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
