import Image from "next/image";
import { UserCheck, Briefcase, Users, UserPlus, UserPlus2 } from "lucide-react";

export function WhyAgentsChooseSection() {
  return (
    <section className="bg-[#313131] mx-auto px-6 py-16 gap-10 rounded-4xl">
      <h2 className="text-4xl md:text-5xl lg:text-6xl lg flex justify-center items-center text-center font-bold text-white mb-10">
        Why Agents Choose Open House Buddy
      </h2>

      <div className="flex justify-center items-center gap-10 lg:flex-row flex-col">
        <div className="flex justify-center">
          <Image
            src="/why-image.png" 
            alt="Agent using Open House Buddy"
            width={500}
            height={500}
            className="rounded-lg"
          />
        </div>

        <div className="text-white">
          <ul className="space-y-6">

            <li>
              <div className="flex items-center gap-6 mb-1">
                <svg className="w-12 h-12 text-black bg-[#FACC15] p-3 rounded-3xl" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" stroke="black"  strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" ><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" x2="19" y1="8" y2="14" /><line x1="22" x2="16" y1="11" y2="11" /></svg>
                <div className="flex flex-col">

                  <h3 className="text-xl font-semibold">
                    Capture every guest instantly
                  </h3>
                  <p className="text-base">
                    Digital sign-in eliminates paper forms and captures accurate
                    contact information.
                  </p>
                </div>
              </div>
            </li>

            <li>
              <div className="flex items-center gap-6 mb-1">
                <svg className="w-12 h-12 text-black bg-[#FACC15] p-3 rounded-3xl" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" stroke="black" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" ><path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" /></svg>                <div className="flex flex-col">

                  <h3 className="text-xl font-semibold">
                    Stay connected automatically
                  </h3>
                  <p className="text-base">
                    Scheduled follow-ups keep you top-of-mind with potential clients.
                  </p>
                </div>
              </div>

            </li>

            <li>
              <div className="flex items-center gap-6 mb-1">
                <svg className="w-12 h-12 text-black bg-[#FACC15] p-3 rounded-3xl" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor"  strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" ><path d="M12 12h.01" /><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /><path d="M22 13a18.15 18.15 0 0 1-20 0" /><rect width="20" height="14" x="2" y="6" rx="2" /></svg>
                <div className="flex flex-col">
                  <h3 className="text-xl font-semibold">
                    Look professional with sleek marketing
                  </h3>
                  <p className="text-base">
                    Branded materials and digital assets impress both visitors and
                    sellers.
                  </p>
                </div>

              </div>
            </li>

            <li>
              <div className="flex items-center gap-6 mb-1">

                <svg className="w-12 h-12 text-black bg-[#FACC15] p-3 rounded-3xl" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" stroke="black"  strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" ><path d="m11 17 2 2a1 1 0 1 0 3-3" /><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" /><path d="m21 3 1 11h-2" /><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" /><path d="M3 4h8" /></svg>                <div className="flex flex-col">
                  <h3 className="text-xl font-semibold">
                    Build relationships with partners
                  </h3>
                  <p className="text-base">
                    Co-Brand with lenders and local businesses.
                  </p>
                </div>

              </div>
            </li>

          </ul>
        </div>
      </div>
    </section>
  );
}
