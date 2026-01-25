const RESEND_ENDPOINT = "https://api.ap-northeast-1.resend.com";
const TO_EMAIL = "kakaonut0604@gmail.com";
const FROM_EMAIL = "contact@tinkertanker.com";

const escapeHtml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const parseBody = (event) => {
  const contentType = (event.headers["content-type"] || event.headers["Content-Type"] || "").toLowerCase();
  const body = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body || "";

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(body || "{}");
    } catch {
      return {};
    }
  }

  if (contentType.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(body));
  }

  return {};
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { Allow: "POST" },
      body: "Method Not Allowed",
    };
  }

  const { name, email, subject, message } = parseBody(event);

  if (!name || !email || !message) {
    return {
      statusCode: 303,
      headers: { Location: "/contact.html?error=1" },
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 303,
      headers: { Location: "/contact.html?error=1" },
    };
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject || "New contact form message");
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

  const emailPayload = {
    from: FROM_EMAIL,
    to: [TO_EMAIL],
    subject: `[Portfolio] ${safeSubject}`,
    reply_to: email,
    html: `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${safeName}</p>
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Subject:</strong> ${safeSubject}</p>
      <p><strong>Message:</strong><br />${safeMessage}</p>
    `,
  };

  try {
    const response = await fetch(`${RESEND_ENDPOINT}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(emailPayload),
    });

    if (!response.ok) {
      return {
        statusCode: 303,
        headers: { Location: "/contact.html?error=1" },
      };
    }

    return {
      statusCode: 303,
      headers: { Location: "/contact.html?sent=1" },
    };
  } catch (error) {
    return {
      statusCode: 303,
      headers: { Location: "/contact.html?error=1" },
    };
  }
};
