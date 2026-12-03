import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar"
import { logoutUser, logoutAllDevices } from "@/features/AuthService/LogoutUser"
import useAuthStore from "@/store/useAuthStore"
import { ChevronsUpDownIcon, LogOutIcon, MonitorSmartphoneIcon, UserIcon } from "lucide-react"
import { useNavigate } from "react-router-dom"

// Name + email of the logged-in user, shown in the trigger and at the top of the menu.
const UserInfo = ({ user }) => (
  <>
    <Avatar className="h-8 w-8 rounded-lg border border-sidebar-border shadow-xs shrink-0">
      <AvatarFallback className="rounded-lg bg-accent text-accent-foreground font-semibold flex items-center justify-center">
        <UserIcon className="h-4 w-4" />
      </AvatarFallback>
    </Avatar>
    <div className="grid flex-1 text-left text-sm leading-tight">
      {/* No colour of its own: it follows the dark sidebar and the light menu */}
      <span className="truncate font-semibold">{user?.name}</span>
      <span className="truncate text-xs opacity-75 font-medium">{user?.email}</span>
    </div>
  </>
)

export function NavUser() {
  const navigate = useNavigate()
  const { isMobile } = useSidebar()
  const user = useAuthStore((state) => state.user)

  return (
    <DropdownMenu>
      {/* Base UI: `render` prop (not Radix `asChild`) so the trigger and the sidebar button are one <button> */}
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            className="w-full flex items-center justify-between text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground transition-colors"
          />
        }
      >
        <UserInfo user={user} />
        <ChevronsUpDownIcon className="ml-auto size-4 opacity-75" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-fit"
        side={isMobile ? "bottom" : "right"}
        align="end"
        sideOffset={4}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm text-popover-foreground">
              <UserInfo user={user} />
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/profile")}>
          <UserIcon />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logoutUser}>
          <LogOutIcon />
          Log out
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logoutAllDevices}>
          <MonitorSmartphoneIcon />
          Log out from all devices
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
