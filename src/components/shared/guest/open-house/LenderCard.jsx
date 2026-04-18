import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Image from "next/image";

export const LenderCard=({ lender })=> {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <Image src={lender?.imageS3Key} alt={lender.name} width={64} height={64} className="rounded-full w-16 h-16 object-cover" />
        <div>
          <h3 className="font-semibold">{lender.name}</h3>
          <p className="text-sm text-gray-500">Loan Officer</p>
        </div>
      </div>
      <Button asChild variant="secondary" className="w-full mt-4 text-white">
        <a href={lender.preApprovalLink || '#'} target="_blank" rel="noopener noreferrer">Get pre-approved</a>
      </Button>
    </Card>
  );
}