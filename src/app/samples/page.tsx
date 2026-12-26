import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function SamplesPage() {
  return <PublicationPage focus="samples" />;
}
