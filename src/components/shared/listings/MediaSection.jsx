"use client";

import { Card } from "@/components/ui/card";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

export default function ReadOnlyMap({ latitude, longitude, address }) {
  const lat = latitude;
  const lon = longitude;

  return (
    <div className="w-full h-[300px] rounded-xl overflow-hidden">
      <MapContainer
        center={[lat, lon]}
        zoom={15}
        scrollWheelZoom={true}
        style={{ width: "100%", height: "100%" }}
        doubleClickZoom={true} // allow zooming
        dragging={true} // allow moving map
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={[lat, lon]}>
          <Popup>
            <div className="text-sm">
              <strong>Address:</strong>
              <br />
              {address || "Selected Property Location"}
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export const ListingMediaSection = ({ videoUrl, address, latitude, longitude }) => {


  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {videoUrl ? (
        <Card className="p-6 border-1 border-gray-300">
          <h2 className="text-lg font-bold mb-4">Video Tour</h2>
          <video controls className="w-full rounded-lg aspect-video bg-black">
            <source src={videoUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </Card>
      ) : (
        <Card className="p-6 flex flex-col items-center justify-center bg-gray-50 text-gray-500 border-2 border-gray-300">
          <h2 className="text-xl font-bold mb-4 text-center">Video Tour</h2>
          No video available.
        </Card>
      )}

      <Card className="p-6 border-2 border-gray-300">
        <h2 className="text-lg font-bold mb-4">Property Location</h2>
        <ReadOnlyMap
          latitude={latitude}
          longitude={longitude}
          address={address}
        />
      </Card>
    </div>
  );
}
