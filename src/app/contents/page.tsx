import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function ContentsPage() {
  return <PublicationPage focus="contents" />;
}
