import { Button } from "@/components/ui/button"
import Link from "next/link"

export const SideBarButton = ({ href, icon: Icon, label, active }) => {
  return (
    <div>
      <Link href={href} passHref>
        <Button
          variant="link"
          className={`w-full justify-start rounded px-6 py-2
          ${active ? "text-yellow-400 border-l-2 border-yellow-400" : "text-[#A0A0A0] hover:text-yellow-400"}`}
          aria-current={active ? "page" : undefined}
        >
          <Icon className="mr-3 h-5 w-5" aria-hidden="true" />
          {label}
        </Button>
      </Link>
    </div>
  )
}
