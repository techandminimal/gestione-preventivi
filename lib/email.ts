import nodemailer from "nodemailer";
import type { Preventivo } from "@/types/preventive";
import type { Customer } from "@/types/customer";
import type {
  BuildPreventivoEmailOptions,
  SendEmailOptions,
} from "@/types/email";
import {
  getPublicQuotePortalUrl,
} from "@/lib/quote-signature";
import { generatePreventivoPdfBuffer } from "@/lib/pdf-generator";
import { resolveCompanyName } from "@/lib/company-name";

const BREVO_API_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const BREVO_SMTP_HOST = "smtp-relay.brevo.com";
const BREVO_SMTP_PORT = 587;
const DEFAULT_SENDER_NAME = "SG Serramenti S.n.c.";
const DEFAULT_SENDER_EMAIL = "techandminimal02@gmail.com";

export function parseSender(rawFrom?: string): { name: string; email: string } {
  const cleaned = (rawFrom ?? process.env.EMAIL_FROM ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
  if (!cleaned) {
    return { name: DEFAULT_SENDER_NAME, email: DEFAULT_SENDER_EMAIL };
  }

  // Formato "Nome <email@dominio.com>"
  const match = cleaned.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    const name =
      match[1].trim().replace(/^["']|["']$/g, "") || DEFAULT_SENDER_NAME;
    const email = match[2].trim();
    return { name, email };
  }

  // Formato solo "email@dominio.com"
  if (cleaned.includes("@")) {
    return { name: DEFAULT_SENDER_NAME, email: cleaned };
  }

  return { name: DEFAULT_SENDER_NAME, email: DEFAULT_SENDER_EMAIL };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildPreventivoEmailHtml({
  preventivo,
  customer,
  customMessage,
  emailType = "initial_quote",
}: BuildPreventivoEmailOptions): string {
  const companyName = resolveCompanyName(
    preventivo.companyName,
    DEFAULT_SENDER_NAME
  );

  const companyClaim =
    preventivo.companyClaim &&
    preventivo.companyClaim !==
      "Fornitura & Posa Certificata Serramenti ad Alta Efficienza" &&
    preventivo.companyClaim !==
      "Fornitura & Posa Certificata Infissi ad Alta Efficienza Energetica"
      ? preventivo.companyClaim
      : "di Sebastiani Giovanni & C. · Infissi, Grate e Serramenti su Misura";

  const issuedAt = preventivo.createdAt
    ? new Date(preventivo.createdAt)
    : new Date();
  const validUntil = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const isFollowup = emailType === "followup";
  const headline = isFollowup
    ? `Promemoria Preventivo ${escapeHtml(preventivo.quoteNumber)}`
    : `Preventivo ${escapeHtml(preventivo.quoteNumber)}`;

  const pdfFileName = `Preventivo-${preventivo.quoteNumber}.pdf`;

  const introHtml = customMessage?.trim()
    ? `<p style="font-size: 14px; line-height: 1.6; color: #333338; margin: 0 0 16px 0; white-space: pre-line;">${escapeHtml(
        customMessage.trim()
      )}</p>`
    : `<p style="font-size: 14px; line-height: 1.6; color: #44444a; margin: 0 0 14px 0;">
        Gentile <strong>${escapeHtml(customer.name)}</strong>,
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #44444a; margin: 0 0 16px 0;">
        ${
          isFollowup
            ? `ti inviamo un cortese promemoria in merito alla nostra proposta commerciale <strong>${escapeHtml(
                preventivo.quoteNumber
              )}</strong>. Trovi nuovamente in allegato a questa email il documento completo in formato PDF (<strong>${escapeHtml(
                pdfFileName
              )}</strong>).`
            : `in allegato a questa email trovi la nostra proposta commerciale <strong>${escapeHtml(
                preventivo.quoteNumber
              )}</strong> in formato PDF (<strong>${escapeHtml(
                pdfFileName
              )}</strong>) con tutti i dettagli tecnici, le tempistiche e il riepilogo economico.`
        }
      </p>`;

  const acceptUrl = getPublicQuotePortalUrl(preventivo.id);
  const rejectUrl = `${acceptUrl}&amp;action=reject`;

  return `
    <!DOCTYPE html>
    <html lang="it">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${headline}</title>
      </head>
      <body style="margin: 0; padding: 32px 16px; background-color: #f7f7f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111113;">
        <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 540px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e5e8; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
          <!-- Header -->
          <tr>
            <td style="padding: 28px 32px 22px 32px; border-bottom: 1px solid #f0f0f2;">
              <div style="font-weight: 700; font-size: 16px; letter-spacing: -0.02em; color: #000000;">
                ${escapeHtml(companyName)}
              </div>
              <div style="font-size: 12px; color: #666670; margin-top: 2px;">
                ${escapeHtml(companyClaim)}
              </div>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 32px;">
              <h1 style="font-size: 20px; font-weight: 600; line-height: 1.3; margin: 0 0 16px 0; color: #111113;">
                ${headline}
              </h1>

              ${introHtml}

              <!-- Box Allegato PDF -->
              <div style="padding: 16px; background-color: #fcfcfd; border: 1px solid #efeff2; border-radius: 8px; margin-bottom: 24px;">
                <div style="font-size: 11px; font-family: monospace; text-transform: uppercase; letter-spacing: 0.05em; color: #888892; margin-bottom: 6px;">
                  Documento PDF Allegato
                </div>
                <div style="font-size: 13px; color: #111113; font-weight: 600;">
                  📄 ${escapeHtml(pdfFileName)}
                </div>
                <div style="font-size: 12px; color: #666670; margin-top: 4px;">
                  Emesso il ${formatDate(issuedAt)} • Valido fino al ${formatDate(validUntil)}
                </div>
              </div>

              <!-- Pulsanti Accettazione / Firma Elettronica e Rifiuto -->
              <div style="padding: 20px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 24px; text-align: center;">
                <div style="font-size: 13px; font-weight: 600; color: #111113; margin-bottom: 6px;">
                  Vuoi confermare o rispondere a questo preventivo?
                </div>
                <div style="font-size: 12px; color: #55555d; margin-bottom: 16px;">
                  Puoi firmare elettronicamente il preventivo online (con codice OTP via email) per accettarlo, oppure rifiutare l'offerta con un click.
                </div>
                <div>
                  <a
                    href="${acceptUrl}"
                    style="display: inline-block; padding: 11px 22px; background-color: #111113; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; border-radius: 6px; margin: 4px 6px;"
                  >
                    Accetta e Firma Preventivo
                  </a>
                  <a
                    href="${rejectUrl}"
                    style="display: inline-block; padding: 11px 18px; background-color: #ffffff; color: #666670; border: 1px solid #d4d4d8; text-decoration: none; font-size: 13px; font-weight: 500; border-radius: 6px; margin: 4px 6px;"
                  >
                    Rifiuta Offerta
                  </a>
                </div>
              </div>

              <p style="font-size: 13px; line-height: 1.5; color: #666670; margin: 0;">
                Restiamo a disposizione per qualsiasi chiarimento.<br>
                Un cordiale saluto,<br>
                <strong>${escapeHtml(companyName)}</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #fafafc; border-top: 1px solid #f0f0f2; font-size: 11px; color: #8c8c96; text-align: center;">
              ${escapeHtml(companyName)} • Proposta commerciale n. ${escapeHtml(preventivo.quoteNumber)}
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

export async function sendEmail({
  to,
  toName,
  subject,
  htmlContent,
  fromOverride,
  attachments = [],
}: SendEmailOptions): Promise<boolean> {
  const rawKey = (
    process.env.BREVO_SMTP_PASS ??
    process.env.BREVO_API_KEY ??
    ""
  )
    .trim()
    .replace(/^["']|["']$/g, "");

  if (!rawKey) {
    console.info("[Email Service] BREVO_API_KEY non impostata. Invio email saltato.");
    return false;
  }

  const sender = parseSender(fromOverride || process.env.EMAIL_FROM);
  const recipientName = (toName ?? "").trim();

  // Se la chiave inizia con "xsmtpsib-", usa il relay SMTP di Brevo (smtp-relay.brevo.com:587)
  if (rawKey.startsWith("xsmtpsib-")) {
    const smtpUser = (process.env.BREVO_SMTP_USER ?? "")
      .trim()
      .replace(/^["']|["']$/g, "");

    if (!smtpUser) {
      console.error(
        "[Email Service] BREVO_SMTP_USER non impostato. Impossibile autenticare su Brevo SMTP."
      );
      return false;
    }

    try {
      console.info(
        `[Email Service] Invio email in corso a ${to} tramite Brevo SMTP (${smtpUser}, da: ${sender.name} <${sender.email}>)...`
      );

      const transporter = nodemailer.createTransport({
        host: BREVO_SMTP_HOST,
        port: BREVO_SMTP_PORT,
        secure: false, // STARTTLS sulla porta 587
        auth: {
          user: smtpUser,
          pass: rawKey,
        },
      });

      const formattedTo = recipientName ? `"${recipientName}" <${to}>` : to;

      const info = await transporter.sendMail({
        from: `"${sender.name}" <${sender.email}>`,
        to: formattedTo,
        replyTo: `"${sender.name}" <${sender.email}>`,
        subject,
        html: htmlContent,
        attachments: attachments.map((att) => ({
          filename: att.filename,
          content: att.content,
          contentType: att.contentType ?? "application/pdf",
        })),
      });

      console.info(
        `[Email Service] Email inviata con successo a ${to} tramite Brevo SMTP (messageId: ${info.messageId})`
      );
      return true;
    } catch (err) {
      console.error("[Email Service] Errore durante l'invio tramite Brevo SMTP:", err);
      return false;
    }
  }

  // Altrimenti, se è una chiave API REST ("xkeysib-"), usa l'API HTTP di Brevo
  try {
    console.info(
      `[Email Service] Invio email in corso a ${to} tramite Brevo API (da: ${sender.name} <${sender.email}>)...`
    );

    const response = await fetch(BREVO_API_ENDPOINT, {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": rawKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: sender.name,
          email: sender.email,
        },
        to: [
          {
            email: to,
            ...(recipientName ? { name: recipientName } : {}),
          },
        ],
        replyTo: {
          name: sender.name,
          email: sender.email,
        },
        subject,
        htmlContent,
        ...(attachments.length > 0
          ? {
              attachment: attachments.map((att) => ({
                name: att.filename,
                content: att.content.toString("base64"),
              })),
            }
          : {}),
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      messageId?: string;
      message?: string;
      code?: string;
    };

    if (!response.ok) {
      console.error(
        `[Email Service] Errore Brevo API (${response.status}):`,
        JSON.stringify(data)
      );
      return false;
    }

    console.info(
      `[Email Service] Email inviata con successo a ${to} tramite Brevo API (messageId: ${data.messageId ?? "n/a"})`
    );
    return true;
  } catch (err) {
    console.error("[Email Service] Errore imprevisto durante l'invio con Brevo API:", err);
    return false;
  }
}

export async function sendPreventivoEmail(options: {
  preventivo: Preventivo;
  customer: Customer;
  recipientEmail?: string;
  subject?: string;
  customMessage?: string;
  emailType?: string;
}): Promise<boolean> {
  const {
    preventivo,
    customer,
    recipientEmail,
    subject,
    customMessage,
    emailType = "initial_quote",
  } = options;

  const targetEmail = (recipientEmail || customer.email || "").trim();
  if (!targetEmail) {
    console.warn("[Email Service] Nessun indirizzo email destinatario disponibile.");
    return false;
  }

  const companyName = resolveCompanyName(
    preventivo.companyName,
    DEFAULT_SENDER_NAME
  );

  const resolvedSubject =
    subject?.trim() ||
    `Preventivo ${preventivo.quoteNumber} — ${companyName}`;

  const htmlContent = buildPreventivoEmailHtml({
    preventivo,
    customer,
    customMessage,
    emailType,
  });

  const pdfBuffer = generatePreventivoPdfBuffer(preventivo, customer);
  const safeQuoteNum = preventivo.quoteNumber.replace(/[^a-zA-Z0-9_-]/g, "-");

  return sendEmail({
    to: targetEmail,
    toName: customer.name,
    subject: resolvedSubject,
    htmlContent,
    attachments: [
      {
        filename: `Preventivo-${safeQuoteNum}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendQuoteOtpEmail(options: {
  to: string;
  toName: string;
  quoteNumber: string;
  companyName?: string;
  otpCode: string;
}): Promise<boolean> {
  const { to, toName, quoteNumber, companyName = DEFAULT_SENDER_NAME, otpCode } = options;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="it">
      <head>
        <meta charset="utf-8">
        <title>Codice OTP Firma Preventivo ${escapeHtml(quoteNumber)}</title>
      </head>
      <body style="margin: 0; padding: 32px 16px; background-color: #f7f7f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111113;">
        <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e5e8; border-radius: 12px; overflow: hidden;">
          <tr>
            <td style="padding: 24px 28px; border-bottom: 1px solid #f0f0f2; font-weight: 700; font-size: 15px;">
              ${escapeHtml(companyName)}
            </td>
          </tr>
          <tr>
            <td style="padding: 28px;">
              <h1 style="font-size: 18px; font-weight: 600; margin: 0 0 12px 0;">
                Codice di verifica per Firma Elettronica
              </h1>
              <p style="font-size: 14px; line-height: 1.55; color: #44444a; margin: 0 0 20px 0;">
                Gentile <strong>${escapeHtml(toName)}</strong>, inserisci il seguente codice OTP a 6 cifre per confermare la Firma Elettronica Semplice (eIDAS) del preventivo <strong>${escapeHtml(quoteNumber)}</strong>:
              </p>
              <div style="padding: 18px; background-color: #f4f4f6; border-radius: 8px; text-align: center; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.25em; color: #111113; margin-bottom: 20px;">
                ${escapeHtml(otpCode)}
              </div>
              <p style="font-size: 12px; color: #666670; margin: 0;">
                Il codice è valido per 10 minuti. Se non hai richiesto tu questa operazione, ignora questa email.
              </p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return sendEmail({
    to,
    toName,
    subject: `Codice OTP ${otpCode} — Firma Preventivo ${quoteNumber}`,
    htmlContent,
  });
}

export async function sendQuoteRequestNotificationEmail(options: {
  to: string;
  commercialName: string;
  quoteNumber: string;
  customerName: string;
  requestType: "question" | "change_request" | "survey";
  text: string;
  proposedAvailability?: string[] | null;
}): Promise<boolean> {
  const {
    to,
    commercialName,
    quoteNumber,
    customerName,
    requestType,
    text,
    proposedAvailability,
  } = options;

  const typeLabels = {
    question: "Domanda / Chiarimento",
    change_request: "Richiesta Modifica",
    survey: "Proposta Sopralluogo",
  };

  const label = typeLabels[requestType] || "Nuova Richiesta";

  const availabilityHtml =
    proposedAvailability && proposedAvailability.length > 0
      ? `
      <div style="margin-top: 14px; padding: 12px; background-color: #f9f9fb; border-radius: 6px; border: 1px solid #e5e5e8;">
        <strong style="font-size: 13px; color: #333;">Disponibilità proposte dal cliente:</strong>
        <ul style="margin: 6px 0 0 0; padding-left: 20px; font-size: 13px; color: #444;">
          ${proposedAvailability.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}
        </ul>
      </div>
    `
      : "";

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="it">
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(label)} - Preventivo ${escapeHtml(quoteNumber)}</title>
      </head>
      <body style="margin: 0; padding: 32px 16px; background-color: #f7f7f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111113;">
        <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 540px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e5e8; border-radius: 12px; overflow: hidden;">
          <tr>
            <td style="padding: 20px 24px; background-color: #1e293b; color: #ffffff; font-weight: 600; font-size: 15px;">
              Portale Preventivi · Notifica Commerciale
            </td>
          </tr>
          <tr>
            <td style="padding: 24px;">
              <h2 style="font-size: 17px; font-weight: 600; margin: 0 0 12px 0; color: #0f172a;">
                ${escapeHtml(label)} dal cliente
              </h2>
              <p style="font-size: 14px; line-height: 1.5; color: #475569; margin: 0 0 16px 0;">
                Ciao <strong>${escapeHtml(commercialName)}</strong>,<br>
                il cliente <strong>${escapeHtml(customerName)}</strong> ha inviato una richiesta per il preventivo <strong>${escapeHtml(quoteNumber)}</strong>.
              </p>
              <div style="padding: 16px; background-color: #f1f5f9; border-left: 4px solid #b89b68; border-radius: 4px; margin-bottom: 16px;">
                <p style="margin: 0; font-size: 14px; color: #1e293b; white-space: pre-wrap;">${escapeHtml(text)}</p>
              </div>

              ${availabilityHtml}

              <p style="font-size: 13px; color: #64748b; margin: 20px 0 0 0;">
                Accedi all'area riservata della dashboard per prendere in carico o rispondere alla richiesta.
              </p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return sendEmail({
    to,
    toName: commercialName,
    subject: `[${label}] Preventivo ${quoteNumber} — ${customerName}`,
    htmlContent,
  });
}
