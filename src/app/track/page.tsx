import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function TrackPage() {
  return <PublicationPage focus="track" />;
}
