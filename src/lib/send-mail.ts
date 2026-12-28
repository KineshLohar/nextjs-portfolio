import "server-only";

import nodemailer from "nodemailer";

const user = process.env.SMTP_SERVER_USERNAME;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_SERVER_HOST || "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user,
    pass: process.env.SMTP_SERVER_PASSWORD,
  },
});

/** Emails the site owner. Replies go to the visitor. */
export async function sendMail({
  replyTo,
  subject,
  text,
  html,
}: {
  replyTo: string;
  subject: string;
  text: string;
  html: string;
}) {
  await transporter.sendMail({
    from: user,
    to: process.env.SITE_MAIL_RECIEVER || user,
    replyTo,
    subject,
    text,
    html,
  });
}
