import { useMutation, useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Option, Result } from "effect";
import { useActionState, useId, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";

import {
  autoReplyPlaceholders,
  maxBodyTemplateLength,
  maxSubjectTemplateLength,
  maxTemplatePlaceholders,
  type TemplateField,
  type TemplateRefusalReason,
} from "@rondyr/deliveries/email-template";

import { CardFormSkeleton } from "~/components/page-pending";
import { ReadFailure } from "~/components/read-failure";
import { FormProblem, SelectField, TextAreaField, TextField } from "~/components/text-field";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import {
  autoReplyLanguages,
  autoReplyQuery,
  autoReplyRefusalOf,
  isAutoReplyLanguage,
  saveAutoReplyMutation,
  testAutoReply,
  type AutoReplyRequestError,
  type AutoReplySettings,
  type TargetTestResult,
} from "~/lib/api/auto-reply";
import type { ManagedForm } from "~/lib/api/forms";
import { statusOf } from "~/lib/api/request";
import { useLanguage } from "~/lib/i18n";

import {
  initialAutoReplyDraft,
  previewAutoReplyDraft,
  toSaveAutoReply,
  withAutoReplyLanguage,
  type AutoReplyDraft,
} from "./auto-reply-draft.ts";

type SaveFailure = AutoReplyRequestError | "unexplained";
type TestOutcome = TargetTestResult | "alreadyRunning" | "limited" | "limitUnavailable" | "notSent";

interface AutoReplyEditorProps {
  readonly organizationId: string;
  readonly form: ManagedForm;
  readonly saved: AutoReplySettings | null;
  readonly sectionRef: RefObject<HTMLElement | null>;
}

function AutoReplyEditor({ organizationId, form, saved, sectionRef }: AutoReplyEditorProps) {
  const { t } = useTranslation();
  const dashboardLanguage = useLanguage();
  const switchId = useId();
  const panelId = useId();
  const scrollTimerRef = useRef<number | null>(null);

  function cancelPendingScroll() {
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
  }

  function scrollIntoViewOnOpen() {
    cancelPendingScroll();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scroll = () => {
      scrollTimerRef.current = null;
      sectionRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    };
    if (reducedMotion) {
      window.requestAnimationFrame(scroll);
    } else {
      // Wait briefly so the 0fr -> 1fr reveal has expanded the scroll range before gliding down.
      scrollTimerRef.current = window.setTimeout(scroll, 110);
    }
  }

  function templateErrorText(field: TemplateField, reason: TemplateRefusalReason) {
    const fieldLabel = t(`inbox.emails.customTemplates.fields.${field}`);
    const max =
      reason === "too-many-placeholders"
        ? maxTemplatePlaceholders
        : field === "subject"
          ? maxSubjectTemplateLength
          : maxBodyTemplateLength;
    return t(`inbox.emails.customTemplates.refusals.${reason}`, { field: fieldLabel, max });
  }

  const [draft, setDraft] = useState<AutoReplyDraft>(() =>
    initialAutoReplyDraft(saved, dashboardLanguage),
  );
  const [editingPaused, setEditingPaused] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saved">("idle");
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const { mutateAsync: saveSettings, isPending: saving } = useMutation(
    saveAutoReplyMutation(organizationId, form.publicId),
  );
  const { mutateAsync: runTest } = useMutation({
    mutationFn: () => testAutoReply(organizationId, form.publicId),
  });
  const [testOutcome, sendTest, testing] = useActionState(async (): Promise<TestOutcome | null> => {
    try {
      return await runTest();
    } catch (cause) {
      if (statusOf(cause) === 409) return "alreadyRunning";
      if (statusOf(cause) === 429) return "limited";
      const refusal = autoReplyRefusalOf(cause);
      if (Option.isSome(refusal) && refusal.value.error === "test-limit-unavailable") {
        return "limitUnavailable";
      }
      return "notSent";
    }
  }, null);

  const expanded = draft.active || editingPaused;
  const preview = previewAutoReplyDraft(draft, form.name);
  const trimmedReplyTo = draft.replyTo.trim();

  function explainFailure(problem: SaveFailure): string {
    if (problem === "unexplained") return t("inbox.forms.autoReply.notSaved");
    switch (problem.error) {
      case "email-field-refused":
        return t("inbox.forms.autoReply.refusals.emailField");
      case "reply-to-refused":
        return problem.reason === "matches-sender"
          ? t("inbox.forms.autoReply.refusals.replyToMatchesSender")
          : t("inbox.forms.autoReply.refusals.invalidReplyTo");
      case "template-refused":
        return templateErrorText(problem.field, problem.reason);
      case "email-provider-missing":
        return t("inbox.emails.missingProvider");
      case "test-limit-unavailable":
        return t("inbox.destinations.test.limitUnavailable");
    }
  }

  function describeTest(outcome: TestOutcome): string {
    if (outcome === "alreadyRunning") return t("inbox.destinations.test.alreadyRunning");
    if (outcome === "notSent") return t("inbox.destinations.test.notSent");
    if (outcome === "limited") return t("inbox.destinations.test.limited");
    if (outcome === "limitUnavailable") return t("inbox.destinations.test.limitUnavailable");
    switch (outcome.outcome) {
      case "delivered":
        return t("inbox.destinations.test.deliveredWithId", { id: outcome.testId });
      case "retryable-failure":
        return t("inbox.destinations.test.retryableFailure", { summary: outcome.summary });
      case "permanent-failure":
        return t("inbox.destinations.test.permanentFailure", { summary: outcome.summary });
    }
  }

  async function handleToggle(active: boolean) {
    setFailure(null);
    setSaveState("idle");
    if (!active) cancelPendingScroll();

    // Brand-new configuration: flipping the switch reveals or collapses the draft without losing edits.
    if (saved === null) {
      setDraft((current) => ({ ...current, active }));
      if (active) scrollIntoViewOnOpen();
      return;
    }

    // While already editing a paused draft, keep the toggle as part of the pending form submission.
    if (editingPaused) {
      setDraft((current) => ({ ...current, active }));
      if (active) setEditingPaused(false);
      return;
    }

    // For a saved auto-reply, flipping the switch persists on/off while preserving unsaved edits.
    try {
      const updated = await saveSettings({
        active,
        emailField: saved.emailField,
        replyTo: saved.replyTo,
        language: saved.language,
        subjectTemplate: saved.subjectTemplate,
        bodyTemplate: saved.bodyTemplate,
      });
      setDraft((current) => ({ ...current, active: updated.active }));
      setEditingPaused(false);
      setSaveState("saved");
      if (updated.active) scrollIntoViewOnOpen();
    } catch (cause) {
      setFailure(Option.getOrElse(autoReplyRefusalOf(cause), (): SaveFailure => "unexplained"));
    }
  }

  function handleCancel() {
    cancelPendingScroll();
    setFailure(null);
    setSaveState("idle");
    setEditingPaused(false);
    setDraft(initialAutoReplyDraft(saved, dashboardLanguage));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    setSaveState("idle");
    try {
      const updated = await saveSettings(toSaveAutoReply(draft));
      setDraft(initialAutoReplyDraft(updated, updated.language));
      setEditingPaused(false);
      setSaveState("saved");
    } catch (cause) {
      setFailure(Option.getOrElse(autoReplyRefusalOf(cause), (): SaveFailure => "unexplained"));
    }
  }

  return (
    <div className="rounded-md bg-muted">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <label
          htmlFor={switchId}
          className="flex cursor-pointer items-center gap-2.5 text-sm font-medium select-none"
        >
          <Switch
            id={switchId}
            checked={draft.active}
            disabled={saving}
            aria-label={t("inbox.forms.autoReply.active")}
            aria-controls={panelId}
            aria-expanded={expanded}
            onCheckedChange={(active) => void handleToggle(active)}
          />
          <span className={cn(!draft.active && "text-muted-foreground")}>
            {t("inbox.forms.autoReply.active")}
          </span>
        </label>

        {!expanded && (
          <div className="flex items-center gap-3">
            {saveState === "saved" && !saving && (
              <output className="text-xs text-muted-foreground">
                {t("inbox.forms.autoReply.saved")}
              </output>
            )}
            {saved !== null && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={() => {
                  setFailure(null);
                  setSaveState("idle");
                  setEditingPaused(true);
                  scrollIntoViewOnOpen();
                }}
              >
                {t("inbox.forms.autoReply.edit")}
              </Button>
            )}
          </div>
        )}
      </div>

      {!expanded && failure !== null && (
        <div className="px-4 pb-3">
          <FormProblem>{explainFailure(failure)}</FormProblem>
        </div>
      )}

      <div
        id={panelId}
        data-open={expanded ? "true" : "false"}
        aria-hidden={!expanded}
        inert={!expanded}
        className="disclosure-panel"
      >
        <div className="disclosure-panel-inner">
          <div className="disclosure-panel-content grid gap-4 border-t border-border/60 px-4 pt-4 pb-4">
            <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={t("inbox.forms.autoReply.emailField")}
                  hint={t("inbox.forms.autoReply.emailFieldHint")}
                  name="emailField"
                  maxLength={100}
                  value={draft.emailField}
                  onChange={(event) => {
                    const emailField = event.currentTarget.value;
                    setDraft((current) => ({ ...current, emailField }));
                    setSaveState("idle");
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
                <TextField
                  label={t("inbox.forms.autoReply.replyTo")}
                  hint={t("inbox.forms.autoReply.replyToHint")}
                  name="replyTo"
                  type="email"
                  maxLength={254}
                  placeholder={t("inbox.forms.autoReply.replyToPlaceholder")}
                  value={draft.replyTo}
                  onChange={(event) => {
                    const replyTo = event.currentTarget.value;
                    setDraft((current) => ({ ...current, replyTo }));
                    setSaveState("idle");
                  }}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
                <TextField
                  label={t("inbox.forms.autoReply.subject")}
                  name="autoReplySubject"
                  maxLength={maxSubjectTemplateLength}
                  value={draft.subjectTemplate}
                  onChange={(event) => {
                    const subjectTemplate = event.currentTarget.value;
                    setDraft((current) => ({ ...current, subjectTemplate }));
                    setSaveState("idle");
                  }}
                  autoComplete="off"
                  required
                />
                <SelectField
                  label={t("inbox.forms.autoReply.language")}
                  name="autoReplyLanguage"
                  value={draft.language}
                  onChange={(event) => {
                    const next = event.currentTarget.value;
                    if (isAutoReplyLanguage(next)) {
                      setDraft((current) => withAutoReplyLanguage(current, next));
                      setSaveState("idle");
                    }
                  }}
                >
                  {autoReplyLanguages.map((language) => (
                    <option key={language} value={language}>
                      {t(`languages.${language}`)}
                    </option>
                  ))}
                </SelectField>
              </div>

              <TextAreaField
                label={t("inbox.forms.autoReply.body")}
                hint={t("inbox.forms.autoReply.placeholders", {
                  list: autoReplyPlaceholders.join(", "),
                })}
                name="autoReplyBody"
                rows={5}
                maxLength={maxBodyTemplateLength}
                value={draft.bodyTemplate}
                onChange={(event) => {
                  const bodyTemplate = event.currentTarget.value;
                  setDraft((current) => ({ ...current, bodyTemplate }));
                  setSaveState("idle");
                }}
                autoComplete="off"
                required
              />

              <section
                aria-label={t("inbox.forms.autoReply.previewLabel")}
                className="grid gap-1.5"
              >
                <h3 className="text-xs font-medium text-muted-foreground">
                  {t("inbox.forms.autoReply.preview")}
                </h3>
                <div className="overflow-hidden rounded-md border border-border/70 bg-background">
                  <div className="grid gap-0.5 border-b border-border/60 px-3.5 py-2.5">
                    {Result.isSuccess(preview.subject) ? (
                      <p className="text-sm font-medium wrap-anywhere text-foreground">
                        {preview.subject.success}
                      </p>
                    ) : (
                      <p className="text-xs text-destructive">
                        {templateErrorText("subject", preview.subject.failure)}
                      </p>
                    )}
                    {trimmedReplyTo !== "" && (
                      <p className="text-xs wrap-anywhere text-muted-foreground">
                        {t("inbox.forms.autoReply.previewReplyTo", { address: trimmedReplyTo })}
                      </p>
                    )}
                  </div>
                  <div className="px-3.5 py-3">
                    {Result.isSuccess(preview.body) ? (
                      <pre className="font-sans text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-foreground/90">
                        {preview.body.success}
                      </pre>
                    ) : (
                      <p className="text-xs text-destructive">
                        {templateErrorText("body", preview.body.failure)}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <FormProblem>{failure === null ? null : explainFailure(failure)}</FormProblem>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" variant="default" disabled={saving}>
                  {saving ? t("inbox.forms.autoReply.saving") : t("inbox.forms.autoReply.save")}
                </Button>
                {(saved === null || editingPaused) && (
                  <Button type="button" variant="ghost" disabled={saving} onClick={handleCancel}>
                    {t("common.cancel")}
                  </Button>
                )}
                <output className="text-sm text-muted-foreground">
                  {saveState === "saved" && !saving ? t("inbox.forms.autoReply.saved") : null}
                </output>
              </div>
            </form>

            {saved !== null && (
              <div className="grid gap-2 border-t border-border/60 pt-3">
                <form action={sendTest} className="flex flex-wrap items-center gap-3">
                  <Button type="submit" size="sm" disabled={testing || saving}>
                    {testing ? t("inbox.forms.autoReply.testing") : t("inbox.forms.autoReply.test")}
                  </Button>
                  {testOutcome !== null && (
                    <output className="text-sm wrap-anywhere text-muted-foreground">
                      {describeTest(testOutcome)}
                    </output>
                  )}
                </form>
                <p className="text-xs text-pretty text-muted-foreground">
                  {t("inbox.forms.autoReply.testHint")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface FormAutoReplyProps {
  readonly organizationId: string;
  readonly form: ManagedForm;
}

/** Per-form respondent auto-reply settings, live preview, and test send. */
export function FormAutoReply({ organizationId, form }: FormAutoReplyProps) {
  const { t } = useTranslation();
  const query = useQuery(autoReplyQuery(organizationId, form.publicId));
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section
      ref={sectionRef}
      aria-label={t("inbox.forms.autoReply.label", { name: form.name })}
      className="mt-12 grid min-w-0 scroll-mt-20 gap-3"
    >
      <div className="grid gap-1">
        <h2 className="font-semibold">{t("inbox.forms.autoReply.title")}</h2>
        <p className="text-xs text-pretty text-muted-foreground">
          {t("inbox.forms.autoReply.description")}
        </p>
      </div>
      {query.isError && (
        <ReadFailure
          cause={query.error}
          title={t("inbox.forms.autoReply.loadFailed")}
          retry={t("common.retry")}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isPending && <CardFormSkeleton label={t("inbox.forms.autoReply.loading")} />}
      {query.isSuccess && (
        <AutoReplyEditor
          key={`${organizationId}:${form.publicId}`}
          organizationId={organizationId}
          form={form}
          saved={query.data}
          sectionRef={sectionRef}
        />
      )}
    </section>
  );
}
