"use client";

import { useState } from "react";
import jsPDF from "jspdf";

const sample =
  "Build a modern website quickly. It should include a contact page. We will provide the logo.";

type Review = {
  summary: string;
  confirmed: { item: string; source: string }[];
  unclear: { item: string; source: string; why: string }[];
  missing: { item: string; whyItMatters: string }[];
  deliverables: { item: string; status: string }[];
  clientQuestions: {
    priority: string;
    question: string;
    reason: string;
  }[];
};

export default function Home() {
  const [requestText, setRequestText] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyse() {
    setLoading(true);
    setError("");
    setReview(null);

    try {
      const r = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestText }),
      });

      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setReview(d.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  function update<K extends keyof Review>(
    section: K,
    index: number,
    patch: Partial<Review[K] extends Array<infer T> ? T : never>
  ) {
    if (!review) return;

    const items = [...(review[section] as any[])];
    items[index] = { ...items[index], ...patch };

    setReview({ ...review, [section]: items });
  }

  function remove(section: keyof Review, index: number) {
    if (!review) return;

    setReview({
      ...review,
      [section]: (review[section] as any[]).filter(
        (_, i) => i !== index
      ),
    });
  }

  function add(section: keyof Review) {
    if (!review) return;

    if (section === "confirmed") {
      setReview({
        ...review,
        confirmed: [...review.confirmed, { item: "New requirement", source: "" }],
      });
    } else if (section === "unclear") {
      setReview({
        ...review,
        unclear: [...review.unclear, {
          item: "New unclear requirement",
          source: "",
          why: "",
        }],
      });
    } else if (section === "missing") {
      setReview({
        ...review,
        missing: [...review.missing, {
          item: "New missing decision",
          whyItMatters: "",
        }],
      });
    } else if (section === "deliverables") {
      setReview({
        ...review,
        deliverables: [...review.deliverables, {
          item: "New deliverable",
          status: "To be confirmed",
        }],
      });
    } else if (section === "clientQuestions") {
      setReview({
        ...review,
        clientQuestions: [...review.clientQuestions, {
          priority: "Medium",
          question: "New client question?",
          reason: "",
        }],
      });
    }
  }

  function copy() {
    if (!review) return;

    const out = [
      "BRIEFREADY PROJECT BRIEF",
      "",
      "ORIGINAL REQUEST",
      requestText,
      "",
      "SUMMARY",
      review.summary,
      "",
      "CONFIRMED REQUIREMENTS",
      ...review.confirmed.map(x => `- ${x.item} [Source: ${x.source}]`),
      "",
      "UNCLEAR REQUIREMENTS",
      ...review.unclear.map(x => `- ${x.item} [Source: ${x.source}] ${x.why}`),
      "",
      "MISSING DECISIONS",
      ...review.missing.map(x => `- ${x.item} — ${x.whyItMatters}`),
      "",
      "DELIVERABLES",
      ...review.deliverables.map(x => `- [${x.status}] ${x.item}`),
      "",
      "CLIENT QUESTIONS",
      ...review.clientQuestions.map(x => `- [${x.priority}] ${x.question} — ${x.reason}`),
    ].join("\n");

    navigator.clipboard.writeText(out).then(() => {
      alert("Brief copied successfully.");
    });
  }


function downloadPDF() {
  if (!review) return;

  const pdf = new jsPDF("p", "mm", "a4");
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 18;
  const CW = W - M * 2;
  let y = 20;

  const navy: [number, number, number] = [16, 29, 53];
  const blue: [number, number, number] = [48, 112, 220];
  const ink: [number, number, number] = [35, 48, 68];
  const muted: [number, number, number] = [105, 119, 140];
  const border: [number, number, number] = [220, 227, 237];

  function header() {
    pdf.setFillColor(...navy);
    pdf.rect(0, 0, W, 31, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.setTextColor(255, 255, 255);
    pdf.text("BriefReady", M, 14);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(185, 204, 231);
    pdf.text("PROJECT REQUIREMENTS BRIEF", M, 22);

    pdf.setFontSize(8);
    pdf.text("CLIENT REVIEW DOCUMENT", W - M, 15, {
      align: "right",
    });
  }

  function newPage() {
    pdf.addPage();
    header();
    y = 43;
  }

  function ensureSpace(height: number) {
    if (y + height > H - 19) {
      newPage();
    }
  }

  function section(title: string, color: [number, number, number]) {
    ensureSpace(45);

    pdf.setFillColor(...color);
    pdf.roundedRect(M, y, 2, 9, 1, 1, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...ink);
    pdf.text(title, M + 7, y + 6);

    y += 15;
  }

  function wrappedText(
    value: string,
    x: number,
    startY: number,
    width: number,
    fontSize = 9,
    color: [number, number, number] = ink
  ) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...color);

    const lines = pdf.splitTextToSize(
      value || "Not provided",
      width
    ) as string[];

    lines.forEach((line) => {
      ensureSpace(5);
      pdf.text(line, x, y);
      y += 4.8;
    });

    return lines.length;
  }

  function paragraph(label: string, value: string) {
    ensureSpace(15);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...ink);
    pdf.text(label, M, y);
    y += 6;

    wrappedText(value, M, y, CW, 9, muted);
    y += 5;
  }

  function itemCard(
    title: string,
    details: string[],
    accent: [number, number, number]
  ) {
    const titleLines = pdf.splitTextToSize(title, CW - 12) as string[];
    const detailLines = details.reduce((total, detail) => {
      return total +
        (pdf.splitTextToSize(detail, CW - 16) as string[]).length;
    }, 0);

    const estimatedHeight =
        8 + titleLines.length * 4.2 +
        detailLines * 4 + details.length * 2 + 4;

    ensureSpace(estimatedHeight);

    const startY = y;

    pdf.setFillColor(248, 250, 253);
    pdf.setDrawColor(...border);
    pdf.roundedRect(M, startY, CW, estimatedHeight, 2, 2, "FD");

    pdf.setFillColor(...accent);
    pdf.roundedRect(M, startY, 2, estimatedHeight, 1, 1, "F");

    y += 5;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...ink);

    titleLines.forEach((line) => {
      pdf.text(line, M + 7, y);
      y += 4.2;
    });

    details.forEach((detail) => {
      const lines = pdf.splitTextToSize(
        detail,
        CW - 16
      ) as string[];

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...muted);

      lines.forEach((line) => {
        pdf.text(line, M + 8, y);
        y += 4.3;
      });

      y += 3;
    });

    y = startY + estimatedHeight + 4;
  }

  // First page
  header();
  y = 44;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.setTextColor(...ink);
  pdf.text("Project Requirements Brief", M, y);
  y += 8;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(...muted);
  pdf.text("Generated by BriefReady", M, y);
  y += 12;

  // Summary
  section("Project Summary", blue);
  paragraph("Overview", review.summary);

  // Original request
  section("Original Client Request", blue);
  paragraph("Client's original message", requestText);

  // Confirmed
  section("Confirmed Requirements", [35, 155, 105]);

  if (!review.confirmed.length) {
    itemCard("No confirmed requirements identified", [], [35, 155, 105]);
  }

  review.confirmed.forEach((x) => {
    itemCard(
      x.item,
      [`Source: ${x.source}`],
      [35, 155, 105]
    );
  });

  // Unclear
  section("Unclear Requirements", [220, 160, 45]);

  if (!review.unclear.length) {
    itemCard("No unclear requirements identified", [], [220, 160, 45]);
  }

  review.unclear.forEach((x) => {
    itemCard(
      x.item,
      [`Original phrase: ${x.source}`, `Clarification: ${x.why}`],
      [220, 160, 45]
    );
  });

  // Missing
  section("Missing Decisions", [210, 85, 105]);

  if (!review.missing.length) {
    itemCard("No missing decisions identified", [], [210, 85, 105]);
  }

  review.missing.forEach((x) => {
    itemCard(
      x.item,
      [`Why it matters: ${x.whyItMatters}`],
      [210, 85, 105]
    );
  });

  // Deliverables
  section("Deliverables Checklist", blue);

  if (!review.deliverables.length) {
    itemCard("No deliverables identified", [], blue);
  }

  review.deliverables.forEach((x) => {
    itemCard(
      x.item,
      [`Status: ${x.status}`],
      blue
    );
  });

  // Client questions
  section("Questions for the Client", blue);

  if (!review.clientQuestions.length) {
    itemCard("No client questions identified", [], blue);
  }

  review.clientQuestions.forEach((x) => {
    itemCard(
      x.question,
      [`Priority: ${x.priority}`, `Reason: ${x.reason}`],
      blue
    );
  });

  // Footer on every page
  const totalPages = pdf.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    pdf.setPage(page);

    pdf.setDrawColor(...border);
    pdf.line(M, H - 14, W - M, H - 14);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...muted);

    pdf.text(
      "BRIEFREADY  |  CONFIDENTIAL PROJECT DOCUMENT",
      M,
      H - 9
    );

    pdf.text(
      `Page ${page} of ${totalPages}`,
      W - M,
      H - 9,
      { align: "right" }
    );
  }

  pdf.save("BriefReady-Project-Brief.pdf");
}

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <header className="mb-10 flex justify-between items-center">
        <div>
          <b className="text-2xl">
            Brief<span className="text-blue-400">Ready</span>
          </b>
          <p className="text-xs text-slate-400">Clarity before commitment.</p>
        </div>
        <span className="text-xs text-slate-400">BINARY BRAINS · MVP</span>
      </header>

      <div className="mb-8 max-w-3xl">
        <p className="mb-3 text-xs font-bold tracking-widest text-cyan-300">
          AI PROJECT BRIEF REVIEWER
        </p>
        <h1 className="text-5xl font-black">
          Turn vague requests into{" "}
          <span className="text-blue-400">clear briefs.</span>
        </h1>
        <p className="mt-4 text-slate-400">
          Paste a client request. See what is confirmed, unclear and still missing.
        </p>
      </div>

      <section className="panel p-6">
        <div className="mb-3 flex justify-between">
          <label htmlFor="request" className="font-bold">
            Original project request
          </label>
          <button
            className="text-sm text-blue-300"
            onClick={() => setRequestText(sample)}
          >
            Try sample
          </button>
        </div>

        <textarea
          id="request"
          className="field min-h-36"
          maxLength={12000}
          value={requestText}
          onChange={e => setRequestText(e.target.value)}
          placeholder="Paste your client's project request..."
        />

        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <span className="text-xs text-slate-500">
            {requestText.length}/12000 characters
          </span>
          <button
            className="primary"
            disabled={loading || requestText.trim().length < 10}
            onClick={analyse}
          >
            {loading ? "Analysing..." : "Generate project brief →"}
          </button>
        </div>

        {error && <p className="mt-3 text-rose-300">{error}</p>}
      </section>

      {review && (
        <section className="mt-8 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-2xl font-bold">Your project brief</h2>
              <p className="text-xs text-slate-400">
                Review and edit the AI-generated results.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
                <button className="primary" onClick={copy}>
                    Copy full brief
                </button>

                <button className="primary" onClick={downloadPDF}>
                    ↓ Download PDF
                </button>
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="mb-2 font-bold">Project summary</h3>
            <textarea
              className="field min-h-20"
              value={review.summary}
              onChange={e => setReview({ ...review, summary: e.target.value })}
            />
            <p className="mt-3 text-xs uppercase text-cyan-300">
              Original request
            </p>
            <p className="mt-2 text-sm text-slate-300">{requestText}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* CONFIRMED */}
            <div className="panel p-5">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="font-bold text-emerald-300">Confirmed</h3>
                <span className="count">{review.confirmed.length}</span>
              </div>

              {review.confirmed.map((x, i) => (
                <details className="requirement" key={i}>
                  <summary>
                    <span>{x.item}</span>
                  </summary>
                  <p className="source-text">{x.source}</p>
                  <label className="edit-label">Requirement</label>
                  <textarea
                    className="field compact-field"
                    value={x.item}
                    onChange={e => update("confirmed", i, { item: e.target.value })}
                  />
                  <label className="edit-label">Original source phrase</label>
                  <textarea
                    className="field compact-field"
                    value={x.source}
                    onChange={e => update("confirmed", i, { source: e.target.value })}
                  />
                  <button className="remove-btn" onClick={() => remove("confirmed", i)}>
                    Remove
                  </button>
                </details>
              ))}

              {review.confirmed.length === 0 && (
                <p className="empty-state">No confirmed requirements identified.</p>
              )}

              <button className="add-btn" onClick={() => add("confirmed")}>
                + Add requirement
              </button>
            </div>

            {/* UNCLEAR */}
            <div className="panel p-5">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="font-bold text-amber-300">Unclear</h3>
                <span className="count">{review.unclear.length}</span>
              </div>

              {review.unclear.map((x, i) => (
                <details className="requirement" key={i}>
                  <summary>{x.item}</summary>
                  <p className="source-text">{x.source}</p>
                  <p className="text-xs text-slate-400">{x.why}</p>

                  <label className="edit-label">Requirement</label>
                  <textarea
                    className="field compact-field"
                    value={x.item}
                    onChange={e => update("unclear", i, { item: e.target.value })}
                  />
                  <label className="edit-label">Original phrase</label>
                  <textarea
                    className="field compact-field"
                    value={x.source}
                    onChange={e => update("unclear", i, { source: e.target.value })}
                  />
                  <label className="edit-label">Why it is unclear</label>
                  <textarea
                    className="field compact-field"
                    value={x.why}
                    onChange={e => update("unclear", i, { why: e.target.value })}
                  />
                  <button className="remove-btn" onClick={() => remove("unclear", i)}>
                    Remove
                  </button>
                </details>
              ))}

              {review.unclear.length === 0 && (
                <p className="empty-state">
                  No ambiguous phrases detected in this request.
                </p>
              )}

              <button className="add-btn" onClick={() => add("unclear")}>
                + Add unclear item
              </button>
            </div>

            {/* MISSING */}
            <div className="panel p-5">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="font-bold text-rose-300">Missing</h3>
                <span className="count">{review.missing.length}</span>
              </div>

              {review.missing.map((x, i) => (
                <details className="requirement" key={i}>
                  <summary>{x.item}</summary>
                  <p className="source-text">{x.whyItMatters}</p>

                  <label className="edit-label">Missing decision</label>
                  <textarea
                    className="field compact-field"
                    value={x.item}
                    onChange={e => update("missing", i, { item: e.target.value })}
                  />
                  <label className="edit-label">Why it matters</label>
                  <textarea
                    className="field compact-field"
                    value={x.whyItMatters}
                    onChange={e => update("missing", i, { whyItMatters: e.target.value })}
                  />
                  <button className="remove-btn" onClick={() => remove("missing", i)}>
                    Remove
                  </button>
                </details>
              ))}

              {review.missing.length === 0 && (
                <p className="empty-state">No missing decisions identified.</p>
              )}

              <button className="add-btn" onClick={() => add("missing")}>
                + Add missing decision
              </button>
            </div>
          </div>

          {/* DELIVERABLES AND QUESTIONS */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel p-5">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="font-bold">Deliverables checklist</h3>
                <span className="count">{review.deliverables.length}</span>
              </div>

              {review.deliverables.map((x, i) => (
                <details className="requirement" key={i}>
                  <summary>
                    <span>{x.item}</span>
                    <span className="status">{x.status}</span>
                  </summary>
                  <input
                    className="field compact-field mt-3"
                    value={x.item}
                    onChange={e => update("deliverables", i, { item: e.target.value })}
                  />
                  <select
                    className="field compact-field mt-2"
                    value={x.status}
                    onChange={e => update("deliverables", i, { status: e.target.value })}
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="To be confirmed">To be confirmed</option>
                  </select>
                  <button className="remove-btn" onClick={() => remove("deliverables", i)}>
                    Remove
                  </button>
                </details>
              ))}

              {review.deliverables.length === 0 && (
                <p className="empty-state">No deliverables identified.</p>
              )}

              <button className="add-btn" onClick={() => add("deliverables")}>
                + Add deliverable
              </button>
            </div>

            <div className="panel p-5">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="font-bold">Questions for the client</h3>
                <span className="count">{review.clientQuestions.length}</span>
              </div>

              {review.clientQuestions.map((x, i) => (
                <details className="requirement" key={i}>
                  <summary>
                    <span>{x.question}</span>
                    <span className="status">{x.priority}</span>
                  </summary>

                  <select
                    className="field compact-field mt-3"
                    value={x.priority}
                    onChange={e => update("clientQuestions", i, { priority: e.target.value })}
                  >
                    <option value="High">High priority</option>
                    <option value="Medium">Medium priority</option>
                    <option value="Low">Low priority</option>
                  </select>
                  <textarea
                    className="field compact-field mt-2"
                    value={x.question}
                    onChange={e => update("clientQuestions", i, { question: e.target.value })}
                  />
                  <textarea
                    className="field compact-field mt-2"
                    value={x.reason}
                    onChange={e => update("clientQuestions", i, { reason: e.target.value })}
                  />
                  <button className="remove-btn" onClick={() => remove("clientQuestions", i)}>
                    Remove
                  </button>
                </details>
              ))}

              {review.clientQuestions.length === 0 && (
                <p className="empty-state">No client questions identified.</p>
              )}

              <button className="add-btn" onClick={() => add("clientQuestions")}>
                + Add client question
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            AI-generated draft. Verify all requirements with the client before work begins.
          </p>
        </section>
      )}

      <footer className="mt-12 border-t border-slate-800 pt-5 text-xs text-slate-500">
        BriefReady · Binary Brains · Alliance University
      </footer>
    </main>
  );
}
