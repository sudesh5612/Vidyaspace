import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  secure: process.env.EMAIL_SECURE === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendInvitationEmail(to: string, inviteLink: string) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: "You're invited to join Cbees LMS",
    html: `<p>Hello,</p>
           <p>You have been invited to join our organization. Click the link below to accept:</p>
           <a href="${inviteLink}">Accept Invitation</a>`,
  });
}
