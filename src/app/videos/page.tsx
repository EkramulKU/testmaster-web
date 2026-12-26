import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function VideosPage() {
  return <PublicationPage focus="videos" />;
}
