import type { ApiTour } from "@/types/tour";
import ToursExplorer from "./explorer/ToursExplorer";

export default function ToursList({ tours }: { tours: ApiTour[] }) {
  return <ToursExplorer tours={tours} />;
}
