"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { listEmailTemplates, type EmailTemplateSummary } from "../_lib/emailStudioApi";

function getErrorMessage(error: unknown) {
  const data =
    typeof error === "object" && error && "data" in error
      ? (error as { data?: unknown }).data
      : undefined;
  return formatAuthErrorPayload(data, "Failed to load templates.");
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB");
}

export default function EmailTemplateListPage() {
  const [items, setItems] = useState<EmailTemplateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const rows = await listEmailTemplates();
        if (!mounted) return;
        setItems(rows);
      } catch (err: unknown) {
        if (!mounted) return;
        setError(getErrorMessage(err));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">Templates</h2>
        <p className="text-sm text-slate-600">
          Manage email templates with structured editing and visual preview.
        </p>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-600">Loading templates...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">{error}</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-slate-600">No templates available.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead className="bg-slate-50 text-sm text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">Name</th>
                  <th className="px-4 py-3 text-start font-medium">Slug</th>
                  <th className="px-4 py-3 text-start font-medium">Status</th>
                  <th className="px-4 py-3 text-start font-medium">Updated</th>
                  <th className="px-4 py-3 text-start font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white text-sm">
                {items.map((template) => (
                  <tr key={template.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{template.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{template.slug}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${
                          template.is_active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {template.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{formatDate(template.updated_at)}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/backoffice/emails/templates/${template.id}`}
                        className="text-[#1677ff] hover:underline"
                      >
                        Open editor
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
