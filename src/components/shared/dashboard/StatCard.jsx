import { Card, CardContent } from "@/components/ui/card";

export const StatCard = ({ icon: Icon, title, value }) => (
  <Card className="py-0">
    <CardContent className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-4">
          <div className="text-xs text-muted-foreground">{title}</div>
          <div className="text-2xl font-semibold">{value}</div>
        </div>
        <div className="rounded-full bg-black/80 text-white p-2">
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </CardContent>
  </Card>
)