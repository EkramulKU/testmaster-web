import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function BookPage() {
  return <PublicationPage focus="overview" />;
}
