
import { Card } from "@/components/ui/card";
import { ImageGallery } from "../../listings/ImageGallery";
import { ListingMediaSection } from "../../listings/MediaSection";
import { AgentCard } from "./AgentCard";
import { LenderCard } from "./LenderCard";
import { formatAddress } from "@/lib/helpers";
import { ListingOverviewSection } from "../../listings/ListingOverviewSection";

export const ActiveOpenHouse = ({ listing, agent, lender, questions, giveawayText }) => {
  return (
    <Card className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="space-y-8">
        <ImageGallery images={listing.images} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <ListingOverviewSection
              address={listing.address}
              price={listing.price}
              squareFt={listing.squareFt}
              bedrooms={listing.bedrooms}
              baths={listing.baths}
              description={listing.description}
            />

          </div>

          <div className="space-y-6">
            {agent && <AgentCard agent={agent} />}
            {lender && <LenderCard lender={lender} />}
          </div>
          
        </div>
        <ListingMediaSection latitude={listing.latitude} longitude={listing.longitude} videoUrl={listing.videoUrl} address={formatAddress(listing.address)} />

      </div>
    </Card>
  );
}