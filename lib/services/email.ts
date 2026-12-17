import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

import { getEnv } from "@/lib/env";

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  const env = getEnv();
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) {
    throw new Error(
      "SMTP_HOST, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM are required to send email",
    );
  }

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
    pool: true,
    maxConnections: 2,
  });

  return transporter;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

export async function sendWelcomeEmail(
  recipient: { email: string; name: string },
  body: string,
): Promise<void> {
  const env = getEnv();
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const safeName =
    recipient.name.replace(/[\r\n]+/g, " ").trim() || "there";
  const htmlBody = paragraphs
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");

  await getTransporter().sendMail({
    from: env.SMTP_FROM,
    to: recipient.email,
    subject: "Welcome to Signalist",
    text: [
      `Hi ${safeName},`,
      "",
      body,
      "",
      "Happy tracking,",
      "Signalist",
      "",
      "Signalist provides information for educational purposes only and is not financial advice.",
    ].join("\n"),
    html: [
      `<p>Hi ${escapeHtml(safeName)},</p>`,
      htmlBody,
      "<p>Happy tracking,<br>Signalist</p>",
      "<p>Signalist provides information for educational purposes only and is not financial advice.</p>",
    ].join(""),
  });
}

export async function sendPriceAlertEmail(input: {
  email: string;
  symbol: string;
  condition: "above" | "below";
  targetPrice: number;
  currentPrice: number;
}): Promise<void> {
  const env = getEnv();
  const direction = input.condition === "above" ? "rose above" : "fell below";
  const subject = `${input.symbol} price alert`;
  const message = `${input.symbol} ${direction} ${input.targetPrice.toFixed(2)}. The latest price is ${input.currentPrice.toFixed(2)} (stock quote currency).`;

  await getTransporter().sendMail({
    from: env.SMTP_FROM,
    to: input.email,
    subject,
    text: [
      message,
      "",
      "Signalist provides information for educational purposes only and is not financial advice.",
    ].join("\n"),
    html: [
      `<p>${escapeHtml(message)}</p>`,
      "<p>Signalist provides information for educational purposes only and is not financial advice.</p>",
    ].join(""),
  });
}

export async function sendDailySummaryEmail(input: {
  email: string;
  date: string;
  summary: string;
}): Promise<void> {
  const env = getEnv();
  const paragraphs = input.summary
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const htmlBody = paragraphs
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const disclaimer =
    "Signalist provides information for educational purposes only and is not financial advice.";

  await getTransporter().sendMail({
    from: env.SMTP_FROM,
    to: input.email,
    subject: `Your Signalist daily market summary - ${input.date}`,
    text: `${input.summary}\n\n${disclaimer}`,
    html: `${htmlBody}<p>${disclaimer}</p>`,
  });
}

export async function sendAdminUpdateEmail(input: {
  email: string;
  title: string;
  body: string;
}): Promise<void> {
  const env = getEnv();
  const paragraphs = input.body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const htmlBody = paragraphs
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const appUrl = env.NEXT_PUBLIC_APP_URL ?? env.BETTER_AUTH_URL;
  const settingsUrl = appUrl ? new URL("/settings", appUrl).toString() : null;
  const settingsText = settingsUrl
    ? `Manage announcement emails: ${settingsUrl}`
    : "Manage your announcement email preference in Signalist settings.";
  const safeSubject = input.title.replace(/[\r\n]+/g, " ").trim();

  await getTransporter().sendMail({
    from: env.SMTP_FROM,
    to: input.email,
    subject: safeSubject,
    text: `${input.body}\n\nYou are receiving this message because you opted in to Signalist product updates.\n${settingsText}`,
    html: [
      htmlBody,
      `<p>You are receiving this message because you opted in to Signalist product updates.</p>`,
      settingsUrl
        ? `<p><a href="${escapeHtml(settingsUrl)}">Manage announcement emails</a></p>`
        : `<p>${escapeHtml(settingsText)}</p>`,
    ].join(""),
  });
}
