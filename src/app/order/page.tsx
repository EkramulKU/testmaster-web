import PublicationPage from "@/components/PublicationPage";

export const revalidate = 300;

export default function OrderPage() {
  return <PublicationPage focus="order" />;
}
