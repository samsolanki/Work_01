import { ScanResults } from "@/components/ScanResults";

export default async function ScanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <ScanResults scanId={id} />
    </div>
  );
}
