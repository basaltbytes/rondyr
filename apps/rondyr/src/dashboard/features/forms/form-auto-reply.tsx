import { useMutation, useQuery } from "@tanstack/react-query";
import { Option, Result } from "effect";
import { useActionState, useId, useState } from "react";
import type { FormEvent } from "react";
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
import { Badge } from "~/components/ui/badge";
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
}

function AutoReplyEditor({ organizationId, form, saved }: AutoReplyEditorProps) {
  const { t } = useTranslation();
  const dashboardLanguage = useLanguage();
  const switchId = useId();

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

  const preview = previewAutoReplyDraft(draft, form.name);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    setSaveState("idle");
    try {
      const updated = await saveSettings(toSaveAutoReply(draft));
      setDraft(initialAutoReplyDraft(updated, updated.language));
      setSaveState("saved");
    } catch (cause) {
      setFailure(Option.getOrElse(autoReplyRefusalOf(cause), (): SaveFailure => "unexplained"));
    }
  }

  return (
    <div className="grid gap-4 rounded-md bg-muted p-4">
      <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor={switchId} className="flex items-center gap-2.5 text-sm font-medium">
            <Switch
              id={switchId}
              checked={draft.active}
              disabled={saving}
              aria-label={t("inbox.forms.autoReply.active")}
              onCheckedChange={(active) => {
                setDraft((current) => ({ ...current, active }));
                setSaveState("idle");
              }}
            />
            <span>{t("inbox.forms.autoReply.active")}</span>
          </label>
          <Badge variant={draft.active ? "success" : "neutral"}>
            {draft.active ? t("inbox.forms.autoReply.on") : t("inbox.forms.autoReply.off")}
          </Badge>
        </div>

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

        <SelectField
          label={t("inbox.forms.autoReply.language")}
          className="max-w-xs"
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

        <TextAreaField
          label={t("inbox.forms.autoReply.body")}
          hint={t("inbox.forms.autoReply.placeholders", {
            list: autoReplyPlaceholders.join(", "),
          })}
          name="autoReplyBody"
          rows={6}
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
          className="grid gap-2 rounded-md border border-border bg-background px-3.5 py-3 text-xs"
        >
          <h3 className="font-medium text-muted-foreground">
            {t("inbox.forms.autoReply.preview")}
          </h3>
          <div className="grid gap-1">
            <span className="font-medium text-muted-foreground">
              {t("inbox.forms.autoReply.previewSubject")}
            </span>
            {Result.isSuccess(preview.subject) ? (
              <p className="font-medium wrap-anywhere text-foreground">{preview.subject.success}</p>
            ) : (
              <p className="text-destructive">
                {templateErrorText("subject", preview.subject.failure)}
              </p>
            )}
          </div>
          <div className="grid gap-1">
            <span className="font-medium text-muted-foreground">
              {t("inbox.forms.autoReply.previewBody")}
            </span>
            {Result.isSuccess(preview.body) ? (
              <pre className="font-sans text-xs wrap-anywhere whitespace-pre-wrap text-foreground">
                {preview.body.success}
              </pre>
            ) : (
              <p className="text-destructive">{templateErrorText("body", preview.body.failure)}</p>
            )}
          </div>
        </section>

        <FormProblem>{failure === null ? null : explainFailure(failure)}</FormProblem>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="default" disabled={saving}>
            {saving ? t("inbox.forms.autoReply.saving") : t("inbox.forms.autoReply.save")}
          </Button>
          <output className="text-sm text-muted-foreground">
            {saveState === "saved" && !saving ? t("inbox.forms.autoReply.saved") : null}
          </output>
        </div>
      </form>

      {saved !== null && (
        <div className="grid gap-2 border-t border-border pt-3">
          <p className="text-xs text-pretty text-muted-foreground">
            {t("inbox.forms.autoReply.testHint")}
          </p>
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
        </div>
      )}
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

  return (
    <section
      aria-label={t("inbox.forms.autoReply.label", { name: form.name })}
      className="mt-12 grid min-w-0 gap-3"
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
        />
      )}
    </section>
  );
}
