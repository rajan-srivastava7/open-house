import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const AgentCard =({ agent })=> {
  const saveContactVCard = () => {
    const vCard = `BEGIN:VCARD
VERSION:3.0
FN:${agent.name}
TEL;TYPE=CELL:${agent.phone || ''}
EMAIL:${agent.email || ''}
END:VCARD`;
    const blob = new Blob([vCard], { type: "text/vcard;charset=utf-8" });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${agent.name}.vcf`;
    link.click();
  };

  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div className="flex items-center space-x-3">
          {agent?.headshotS3Key ? (
            <img
              src={agent.headshotS3Key}
              alt={`${agent?.firstName} ${agent?.lastName}`}
              className="w-16 h-16 rounded-full object-cover"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gray-300 flex items-center justify-center text-white font-semibold">
              {agent?.firstName?.[0]?.toUpperCase() || ''}
              {agent?.lastName?.[0]?.toUpperCase() || ''}
            </div>
          )}

          <div>
            <h3 className="font-semibold">
              {agent?.firstName || agent?.lastName
                ? `${agent?.firstName || ''} ${agent?.lastName || ''}`.trim()
                : 'Unknown Agent'}
            </h3>
            <p className="text-sm text-gray-500">Realtor</p>
          </div>
        </div>

      </div>
      <Button onClick={saveContactVCard} className="w-full mt-4 bg-yellow-400 hover:bg-yellow-500 text-black">
        Save contact info
      </Button>
    </Card>
  );
}