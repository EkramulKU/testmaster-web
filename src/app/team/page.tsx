import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function TeamPage() {
  return <PublicationPage focus="team" />;
}
