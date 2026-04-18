import { Card } from "@/components/ui/card";

export const StatusCard= ({ icon, title, message }) => {
  return (
    <Card className="max-w-md mx-auto mt-20 p-8 text-center flex flex-col items-center gap-4">
      <div className="text-yellow-500">{icon}</div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-gray-600">{message}</p>
    </Card>
  );
}