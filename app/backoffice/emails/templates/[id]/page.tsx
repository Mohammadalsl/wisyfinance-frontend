"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  getEmailTemplate,
  renderTemplatePreview,
  sendTemplateTestEmail,
  updateEmailTemplate,
  type PreviewMode,
} from "../../_lib/emailStudioApi";

function getErrorMessage(error: unknown, fallback: string) {
  const data =
    typeof error === "object" && error && "data" in error
      ? (error as { data?: unknown }).data
      : undefined;
  return formatAuthErrorPayload(data, fallback);
}

const previewWidths: Record<PreviewMode, string> = {
  mobile: "max-w-[390px]",
  tablet: "max-w-[768px]",
  desktop: "max-w-full",
};

export default function EmailTemplateEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [templateId, setTemplateId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  const [subject, setSubject] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [textContent, setTextContent] = useState("");
  const [testEmail, setTestEmail] = useState("");

  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  const [previewMode, setPreviewMode] = useState<PreviewMode>("desktop");
  const [previewHtml, setPreviewHtml] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const resolved = await params;
        if (!mounted) return;
        setTemplateId(resolved.id);
        const data = await getEmailTemplate(resolved.id);
        if (!mounted) return;
        setSubject(data.subject);
        setHtmlContent(data.html_content);
        setTextContent(data.text_content);
        const rendered = await renderTemplatePreview(resolved.id, {
          subject: data.subject,
          html_content: data.html_content,
          text_content: data.text_content,
        });
        if (!mounted) return;
        setPreviewHtml(rendered.html);
      } catch (err: unknown) {
        if (mounted) setError(getErrorMessage(err, "Failed to load template."));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [params]);

  const previewDoc = useMemo(() => previewHtml || "", [previewHtml]);

  async function handleSave() {
    if (!templateId) return;
    try {
      setSaving(true);
      setError("");
      setStatusMessage("");
      const updated = await updateEmailTemplate(templateId, {
        subject,
        html_content: htmlContent,
        text_content: textContent,
      });
      setSubject(updated.subject);
      setHtmlContent(updated.html_content);
      setTextContent(updated.text_content);
      setStatusMessage("Template saved successfully.");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Save failed."));
    } finally {
      setSaving(false);
    }
  }

  async function handlePreview() {
    if (!templateId) return;
    try {
      setPreviewing(true);
      setError("");
      const rendered = await renderTemplatePreview(templateId, {
        subject,
        html_content: htmlContent,
        text_content: textContent,
      });
      setPreviewHtml(rendered.html);
      setStatusMessage("Preview reloaded from backend.");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Preview failed."));
    } finally {
      setPreviewing(false);
    }
  }

  async function handleSendTest() {
    if (!templateId || !testEmail.trim()) return;
    try {
      setSendingTest(true);
      setError("");
      setStatusMessage("");
      await sendTemplateTestEmail(templateId, {
        to_email: testEmail.trim(),
        subject,
        html_content: htmlContent,
        text_content: textContent,
      });
      setStatusMessage(`Test email sent to ${testEmail.trim()}.`);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to send test email."));
    } finally {
      setSendingTest(false);
    }
  }

  if (loading) {
    return <div className="py-8 text-center text-slate-600">Loading template...</div>;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/backoffice/emails/templates" className="text-sm text-[#1677ff] hover:underline">
            Back to templates
          </Link>
          <h2 className="mt-1 text-2xl font-semibold">Template Editor</h2>
          <p className="text-sm text-slate-600">Edit content, preview visual output, and send test emails.</p>
        </div>
      </div>

      {(error || statusMessage) && (
        <Card className={`p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
          {error || statusMessage}
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Subject</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Email subject" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">HTML content</label>
            <textarea
              value={htmlContent}
              onChange={(e) => setHtmlContent(e.target.value)}
              className="min-h-[220px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:ring-2 focus:ring-[#1677ff]/20"
              placeholder="<html>...</html>"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Text content</label>
            <textarea
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              className="min-h-[120px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
              placeholder="Plain text fallback"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving..." : "Save template"}
            </Button>
            <Button variant="secondary" onClick={() => void handlePreview()} disabled={previewing}>
              {previewing ? "Reloading..." : "Reload from backend"}
            </Button>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4">
            <p className="text-sm font-medium">Send test email</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="qa@wisyfinance.com"
              />
              <Button onClick={() => void handleSendTest()} disabled={sendingTest || !testEmail.trim()}>
                {sendingTest ? "Sending..." : "Send test"}
              </Button>
            </div>
          </div>
        </Card>

        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">Visual Preview</h3>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs">
              {(["mobile", "tablet", "desktop"] as PreviewMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setPreviewMode(mode)}
                  className={`rounded-md px-2 py-1 font-medium transition ${
                    previewMode === mode ? "bg-white text-[#1677ff] shadow-sm" : "text-slate-600"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-600">
            Preview is rendered directly from backend HTML output with no frontend style overrides.
          </p>
          <div className="rounded-2xl border border-slate-200 bg-slate-100 p-3">
            <div className={`mx-auto transition-all ${previewWidths[previewMode]}`}>
              <iframe
                title="Email visual preview"
                className="h-[560px] w-full rounded-xl border border-slate-200 bg-white"
                srcDoc={previewDoc}
              />
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
