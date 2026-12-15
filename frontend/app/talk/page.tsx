import Talk from "./Talk";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ context?: string }>;
}) {
  const id = (await searchParams).context || "general";
  return <Talk key={id} id={id} />;
}
