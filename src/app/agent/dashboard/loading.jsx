import Loader from "@/components/loader";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <Loader/>
      </div>
    </div>
  )
}
