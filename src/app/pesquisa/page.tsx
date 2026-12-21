import type { Metadata } from "next";
import FeedbackWizard from "./wizard";

export const metadata: Metadata = {
  title: "Sua voz na Casa",
  description: "Pesquisa voluntária da Igreja Casa Forte Erechim, aberta a todos e sem cadastro.",
  alternates: { canonical: "/pesquisa" },
};

export default function FeedbackPage() {
  return <FeedbackWizard />;
}
