import DealScreen from "@/components/DealScreen";
export default function Page({ params }: { params: { id: string } }) {
  return <DealScreen id={Number(params.id)} juryFocus />;
}
