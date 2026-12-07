
import { Resend } from "resend";

export async function sendReservationEmail({
  name,
  email,
  property,
}: {
  name: string;
  email: string;
  property: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.ALERT_EMAIL;

  if (!apiKey || !from || !to) {
    throw new Error("Configuration Resend incomplète");
  }

  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from: `Casavivienda <${from}>`,
    to: [to],
    replyTo: email,
    subject: `Nouvelle réservation : ${property}`,
    text: [
      "Nouvelle demande de réservation",
      `Client : ${name}`,
      `Email : ${email}`,
      `Appartement : ${property}`,
    ].join("\n"),
  });

  if (error) {
    console.error("RESEND_ERROR", error);
    throw new Error("Échec de l'envoi de l'alerte");
  }

  return data;
}
