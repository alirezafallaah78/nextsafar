import type { ApiTour } from "@/types/tour";
import ToursExplorer from "./explorer/ToursExplorer";

export default function ToursList({ tours, now }: { tours: ApiTour[]; now: number }) {
  return <ToursExplorer tours={tours} serverNow={now} />;
}
