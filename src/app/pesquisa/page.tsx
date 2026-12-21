import type { Metadata } from "next";
import FeedbackWizard from "./wizard";

const shareTitle = "Sua voz na Casa · Pesquisa da Casa Forte";
const shareDescription = "Conte o que podemos melhorar. A pesquisa é aberta a membros e visitantes, sem cadastro.";
const shareImage = {
  url: "/images/pesquisa-casa-forte-convite.jpg",
  width: 1200,
  height: 630,
  alt: "Pesquisa da Casa Forte: Sua voz na Casa. Conte o que podemos melhorar. Responda à pesquisa.",
};

export const metadata: Metadata = {
  title: "Sua voz na Casa",
  description: "Pesquisa voluntária da Igreja Casa Forte Erechim, aberta a todos e sem cadastro.",
  alternates: { canonical: "/pesquisa" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/pesquisa",
    siteName: "Igreja Casa Forte Erechim",
    title: shareTitle,
    description: shareDescription,
    images: [{ ...shareImage, type: "image/jpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: shareDescription,
    images: [shareImage],
  },
};

export default function FeedbackPage() {
  return <FeedbackWizard />;
}
