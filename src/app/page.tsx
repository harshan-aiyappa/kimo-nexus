import { Portfolio } from "@/components/Portfolio";
import { loadEvalSnapshot } from "@/lib/evals/latest";

// The About bento shows the assistant's latest eval result; re-read at most every 6 hours.
export const revalidate = 21600;

export default async function Page() {
  return <Portfolio evals={await loadEvalSnapshot()} />;
}
