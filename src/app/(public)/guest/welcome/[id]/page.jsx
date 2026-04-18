"use client";

import React, { useRef, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CircleCheck,
  CircleQuestionMark,
  ShieldHalf,
  Phone,
  Mail,
  Contact,
} from "lucide-react";
import { api } from "@/lib/api";
import Loader from "@/components/loader";

export default function GuestPanel() {
  const { id } = useParams(); // This is the Agent ID
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const response = await api(`/api/guest/welcome/${id}`);
        if (!response.success) {
          throw new Error(response.message || "Failed to load data");
        }
        setData(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (isLoading) return <div className="h-screen flex items-center justify-center"><Loader /></div>;
  if (error) return <div className="h-screen flex items-center justify-center text-red-500">Error: {error}</div>;
  if (!data) return <div className="h-screen flex items-center justify-center text-gray-500">Agent not found.</div>;

  const { videoUrl, agent, lender } = data;

  return (
    <main className="flex flex-col items-center bg-white text-black px-4 py-10 space-y-10 min-h-screen">

      <section className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Thank You for Visiting!</h1>
        <p className="text-gray-600">
          A personal message from <span className="font-semibold text-black">{agent.name}</span>
        </p>
      </section>

      {videoUrl && (
        <section className="w-full max-w-3xl">
          <div className="relative bg-black rounded-2xl overflow-hidden shadow-lg">
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-auto"
              controls
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              playsInline
            />
          </div>
        </section>
      ) }

      <section className="text-center w-full max-w-5xl space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Meet Your Real Estate Team</h2>
          <p className="text-gray-600 text-sm">
            Connect with our expert professionals to make your home buying
            journey smooth
          </p>
        </div>

        <div className="flex justify-center">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-fit">

            <Card className="shadow-lg border border-gray-100 w-full md:w-96 mx-auto hover:shadow-xl transition-shadow duration-300">
              <CardContent className="p-4 flex flex-col items-center text-center space-y-2">
                <div className="relative w-20 h-20">
                  <div className="absolute inset-0 rounded-full bg-yellow-400/30 blur-xl"></div>
                  <img
                    src={agent.image || "https://via.placeholder.com/150?text=Agent"}
                    alt={agent.name}
                    className="relative w-20 h-20 rounded-full object-cover border-4 border-yellow-400 shadow-sm"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-semibold text-lg text-gray-800">
                    {agent.name}
                  </h3>
                  <p className="text-gray-600 text-sm">{agent.title}</p>
                </div>

                <div className="space-y-1 text-sm text-gray-700 w-full">
                  {agent.phone && (
                    <div className="flex items-center justify-center gap-2">
                      <Phone className="w-4 h-4 text-gray-800" />
                      <a href={`tel:${agent.phone}`} >{agent.phone}</a>
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-2">
                    <Mail className="w-4 h-4  text-gray-800" />
                    <a href={`mailto:${agent.email}`} >{agent.email}</a>

                  </div>
                </div>

                <Button
                  variant="outline"
                  className="bg-yellow-400 text-black hover:bg-yellow-500 w-full rounded-md flex items-center justify-center gap-2 font-medium mt-2"
                >
                  <Contact className="w-4 h-4" />
                  Save Contact Info
                </Button>
              </CardContent>
            </Card>

            {lender ? (
              <Card className="shadow-lg border border-gray-100 w-full md:w-96 mx-auto hover:shadow-xl transition-shadow duration-300">
                <CardContent className="p-4 flex flex-col items-center text-center space-y-2">
                  <div className="relative w-20 h-20">
                    <div className="absolute inset-0 rounded-full bg-yellow-400/30 blur-xl"></div>
                    <img
                      src={lender.image || "https://via.placeholder.com/80"}
                      alt={lender.name}
                      className="relative w-20 h-20 rounded-full object-cover border-4 border-yellow-400 shadow-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-semibold text-lg text-gray-800">
                      {lender.name}
                    </h3>
                    <p className="text-gray-600 text-sm">{lender.title}</p>
                  </div>

                  <div className="space-y-1 text-sm text-gray-700 w-full">
                    <div className="flex items-center justify-center gap-2">
                      <Phone className="w-4 h-4  text-gray-800" />
                      <a href={`tel:${lender.phone}`} >{lender.phone}</a>

                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <Mail className="w-4 h-4  text-gray-800" />
                      <a href={`mailto:${lender.email}`} >{lender.email}</a>

                    </div>
                  </div>

                  <Button
                    variant="outline"
                    className="bg-yellow-400 text-black hover:bg-yellow-500 w-full rounded-md flex items-center justify-center gap-2 font-medium mt-2"
                  >
                    <Contact className="w-4 h-4" />
                    Save Contact Info
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="hidden md:flex flex-col items-center justify-center text-gray-400 text-sm border-2 border-dashed border-gray-100 rounded-xl p-8 w-full max-w-sm">
                <p>No preferred lender assigned.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {lender?.preApprovalLink && (
        <section className="w-full max-w-3xl">
          <Card className="shadow-md border border-gray-200">
            <CardContent className="p-6 space-y-4 flex flex-col items-center text-center">
              <div className="bg-gray-800 p-3 rounded-full flex items-center justify-center w-12 h-12 mb-2">
                <CircleCheck className="text-white w-6 h-6" />
              </div>

              <h3 className="text-xl font-semibold">
                Ready to Take the Next Step?
              </h3>

              <p className="text-gray-600 text-sm">
                Get pre-approved for your mortgage in minutes. Our streamlined
                process makes it easy to understand your budget and move forward
                with confidence.
              </p>

              <a
                href={lender.preApprovalLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button className="rounded-md flex items-center gap-2">
                  <CircleQuestionMark className="w-4 h-4" />
                  Get Pre-Approved Now
                </Button>
              </a>

              <div className="flex items-center justify-center gap-2 mt-2 text-xs text-gray-500">
                <div className="rounded-full flex items-center justify-center w-6 h-6 bg-gray-700 flex-shrink-0">
                  <ShieldHalf className="text-white w-3.5 h-3.5" />
                </div>
                <p>
                  Secure process • No impact on credit score • Takes 3–5 minutes
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

    </main>
  );
}