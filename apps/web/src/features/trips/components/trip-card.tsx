import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Calendar, MapPin, DollarSign, Users } from "lucide-react";
import type { Trip } from "../type";

interface IParams {
  data: Trip;
}
const TripCard = ({ data }: IParams) => {
  if (!data) return null;

  const statusColors = {
    DRAFT: "bg-gray-100 text-gray-700 border-gray-300",
    PUBLISHED: "bg-green-100 text-green-700 border-green-300",
    IN_PROGRESS: "bg-orange-100 text-orange-700 border-orange-300",
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getCoverImage = () => {
    return (
      data.medias?.[0]?.url ||
      "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80"
    );
  };

  const getDestinationSummary = () => {
    const cities = data.itineraries.DESTINATION?.map(
      (d) => d.location.city,
    ).filter(Boolean);
    const uniqueCities = [...new Set(cities)];
    if (uniqueCities.length === 0) return "No itineraries";
    if (uniqueCities.length === 1) return uniqueCities[0];
    if (uniqueCities.length === 2) return uniqueCities.join(" → ");
    return `${uniqueCities[0]} → ${uniqueCities[uniqueCities.length - 1]} (+${
      uniqueCities.length - 2
    })`;
  };

  const getLowestPrice = () => {
    if (!data.prices || data.prices.length === 0) return null;
    const prices = data.prices
      .map((p) => parseFloat(p.price))
      .filter((p) => !isNaN(p));
    return prices.length > 0 ? Math.min(...prices) : null;
  };

  const lowestPrice = getLowestPrice();

  return (
    <Card className="hover:border-primary cursor-pointer duration-300">
      <CardHeader>
        <CardTitle>{data.title}</CardTitle>
        <CardDescription>
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${
              statusColors[data.status]
            }`}
          >
            {data.status}
          </span>
        </CardDescription>
      </CardHeader>
    </Card>
  );
};

export default TripCard;
