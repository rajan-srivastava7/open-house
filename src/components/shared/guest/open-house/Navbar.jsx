import { Button } from "@/components/ui/button";
import Image from "next/image";

export const SimpleNavbar =({ onRegisterClick })=> {
  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2 text-xl font-bold ">
            <Image alt="Logo" src="/logo.png" width={30} height={30} />
            <span className=" font-semibold text-sm">Open House Buddy</span>
          </div>
          <Button onClick={onRegisterClick}>Register</Button>
        </div>
      </div>
    </nav>
  );
}