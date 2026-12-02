"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { SITE_HOST } from "@/lib/site";

type Props = {
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Откуда нажали — уходит в GA4 вместе с form_start/generate_lead */
  source?: string;
};

/**
 * Кнопка «Получить смету за 24 часа» + модалка с короткой формой.
 * Два обязательных поля (имя, контакт) и необязательное описание задачи:
 * барьер входа минимальный, заявка уходит в тот же /api/lead, что и большая
 * форма в контактах, поэтому ничего дополнительно настраивать на проде не нужно.
 */
export default function EstimateCta({
  label = "Получить смету за 24 часа →",
  className = "btn-primary",
  style,
  source = "estimate",
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={className}
        style={style}
        onClick={() => {
          setOpen(true);
          trackEvent("form_start", { form: "estimate_modal", placement: source });
        }}
      >
        {label}
      </button>
      {open && <EstimateDialog source={source} onClose={() => setOpen(false)} />}
    </>
  );
}

function EstimateDialog({ source, onClose }: { source: string; onClose: () => void }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [task, setTask] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "fallback">("idle");
  const [mailtoHref, setMailtoHref] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    nameRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const message = task.trim() ? task.trim() : "Запрос сметы за 24 часа";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Напишите, как к вам обращаться");
      return;
    }
    if (contact.trim().length < 3) {
      setError("Оставьте телефон, Telegram или email");
      return;
    }
    setError("");
    setStatus("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), contact: contact.trim(), message }),
      });
      if (res.ok) {
        setStatus("sent");
        trackEvent("generate_lead", { form: "estimate_modal", placement: source });
        return;
      }
      throw new Error(`HTTP ${res.status}`);
    } catch {
      setMailtoHref(
        `mailto:zaiko.eugene@gmail.com?subject=${encodeURIComponent(
          "Запрос сметы с сайта " + SITE_HOST
        )}&body=${encodeURIComponent(
          `Запрос сметы с ${SITE_HOST}\nИмя: ${name}\nКонтакт: ${contact}\n\n${message}`
        )}`
      );
      setStatus("fallback");
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "14px 16px",
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "var(--text)",
    fontFamily: "var(--font-body)",
    fontSize: "0.92rem",
    outline: "none",
    borderRadius: 0,
    boxSizing: "border-box",
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1001,
        background: "rgba(0,0,0,0.72)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="estimate-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 460,
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          background: "var(--bg)",
          border: "1px solid var(--border)",
          padding: "32px 28px",
          position: "relative",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          style={{
            position: "absolute",
            top: 12,
            right: 14,
            background: "none",
            border: "none",
            color: "var(--muted)",
            fontSize: "1.4rem",
            cursor: "pointer",
            lineHeight: 1,
          }}
        >
          ×
        </button>

        {status === "sent" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: "2rem",
                textTransform: "uppercase",
                color: "var(--accent)",
                lineHeight: 0.95,
              }}
            >
              Заявка у меня
            </div>
            <p style={{ color: "var(--muted)", lineHeight: 1.7, margin: 0 }}>
              Отвечу в течение 24 часов в рабочее время и назову точную цену. Если срочно —
              Telegram <a href="https://t.me/rahunak" style={{ color: "var(--accent)" }}>@rahunak</a>.
            </p>
          </div>
        ) : status === "fallback" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: "1.6rem",
                textTransform: "uppercase",
                color: "var(--accent)",
                lineHeight: 0.95,
              }}
            >
              Отправка не прошла
            </div>
            <p style={{ color: "var(--muted)", lineHeight: 1.7, margin: 0 }}>
              Письмо уже составлено — отправьте его из почты. Либо напишите сразу в Telegram:{" "}
              <a href="https://t.me/rahunak" style={{ color: "var(--accent)" }}>@rahunak</a>.
            </p>
            <a
              href={mailtoHref}
              className="btn-primary"
              style={{ textDecoration: "none", textAlign: "center" }}
            >
              Открыть письмо →
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <div className="section-label" style={{ marginBottom: 8 }}>
                {"// Смета за 24 часа"}
              </div>
              <h2
                id="estimate-title"
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: "1.9rem",
                  lineHeight: 0.98,
                  textTransform: "uppercase",
                  margin: 0,
                }}
              >
                Что за сайт и <span style={{ color: "var(--accent)" }}>сколько стоит</span>
              </h2>
              <p style={{ color: "var(--muted)", fontSize: "0.86rem", lineHeight: 1.6, margin: "10px 0 0" }}>
                Два поля, без брифа. Посмотрю задачу и назову цену и срок в течение 24 часов.
              </p>
            </div>

            <input
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Как к вам обращаться"
              autoComplete="name"
              style={inputStyle}
              aria-label="Как к вам обращаться"
            />
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Telegram, телефон или email"
              autoComplete="email"
              style={inputStyle}
              aria-label="Telegram, телефон или email"
            />
            <textarea
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="Пара слов о задаче (необязательно)"
              rows={3}
              style={{ ...inputStyle, resize: "vertical" }}
              aria-label="Пара слов о задаче"
            />

            {error && <div style={{ color: "#ff8a8a", fontSize: "0.82rem" }}>{error}</div>}

            <button
              type="submit"
              className="btn-primary"
              disabled={status === "sending"}
              style={{ width: "100%", opacity: status === "sending" ? 0.6 : 1 }}
            >
              {status === "sending" ? "Отправляю…" : "Получить смету →"}
            </button>

            <p style={{ color: "var(--muted)", fontSize: "0.7rem", lineHeight: 1.5, margin: 0 }}>
              Без спама и рассылок. Отвечаю лично.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
