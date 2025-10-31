'use client';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import {
  Home,
  Plane,
  FileText,
  Ticket,
  Users,
  BarChart2,
  Settings,
  LifeBuoy,
  LogOut,
  ChevronDown,
  Package,
  Briefcase,
} from 'lucide-react';
import { AppLogo } from '@/components/app-logo';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { InvoiceProvider } from '@/context/InvoiceContext';
import { SeriesProvider } from '@/context/SeriesContext';
import { CustomerProvider } from '@/context/CustomerContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { InventoryProvider } from '@/context/InventoryContext';
import { BookingProvider } from '@/context/BookingContext';

const navItems = [
  { href: '/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/book-flight', icon: Plane, label: 'Book a Flight' },
  { href: '/bookings', icon: Briefcase, label: 'Bookings' },
  { href: '/invoices', icon: FileText, label: 'Invoices' },
  { href: '/series', icon: Ticket, label: 'Series' },
  { href: '/inventory', icon: Package, label: 'Inventory' },
  { href: '/customers', icon: Users, label: 'Customers' },
  { href: '/reports', icon: BarChart2, label: 'Reports' },
];

const bottomNavItems = [
  { href: '/settings', icon: Settings, label: 'Settings' },
  { href: '/help', icon: LifeBuoy, label: 'Help & Support' },
];

function NavItem({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string }) {
  const pathname = usePathname();
  const isActive = pathname.startsWith(href) && (href !== '/dashboard' || pathname === '/dashboard');

  return (
    <SidebarMenuItem asChild>
      <Link href={href}>
        <SidebarMenuButton isActive={isActive} tooltip={label}>
          <Icon />
          <span>{label}</span>
        </SidebarMenuButton>
      </Link>
    </SidebarMenuItem>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
      <SettingsProvider>
        <CustomerProvider>
          <InventoryProvider>
            <SeriesProvider>
              <InvoiceProvider>
                <BookingProvider>
                  <SidebarProvider>
                    <Sidebar>
                      <SidebarHeader>
                        <AppLogo />
                      </SidebarHeader>
                      <SidebarContent>
                        <SidebarMenu>
                          {navItems.map((item) => (
                            <NavItem key={item.href} {...item} />
                          ))}
                        </SidebarMenu>
                      </SidebarContent>
                      <SidebarFooter>
                        <SidebarMenu>
                          {bottomNavItems.map((item) => (
                            <NavItem key={item.href} {...item} />
                          ))}
                        </SidebarMenu>
                        <div className="w-full border-t border-sidebar-border mt-2 pt-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="w-full justify-start items-center gap-2 p-2 h-auto">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src="https://picsum.photos/seed/1/100/100" alt="User" />
                                  <AvatarFallback>JD</AvatarFallback>
                                </Avatar>
                                <div className="text-left hidden group-data-[state=expanded]:block">
                                  <p className="text-sm font-medium">Junaid Bhat</p>
                                  <p className="text-xs text-muted-foreground">junaidbhat00011@gmail.com</p>
                                </div>
                                <ChevronDown className="ml-auto h-4 w-4 hidden group-data-[state=expanded]:block" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56 mb-2" align="end" forceMount>
                              <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                  <p className="text-sm font-medium leading-none">Junaid Bhat</p>
                                  <p className="text-xs leading-none text-muted-foreground">
                                    junaidbhat00011@gmail.com
                                  </p>
                                </div>
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem asChild>
                                <Link href="/settings">
                                  <Settings className="mr-2 h-4 w-4" />
                                  <span>Settings</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href="/help">
                                  <LifeBuoy className="mr-2 h-4 w-4" />
                                  <span>Support</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem asChild>
                                <Link href="/login">
                                  <LogOut className="mr-2 h-4 w-4" />
                                  <span>Log out</span>
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </SidebarFooter>
                    </Sidebar>
                    <SidebarInset>
                      <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-4 md:hidden">
                        <SidebarTrigger />
                        <AppLogo />
                      </header>
                      <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
                    </SidebarInset>
                  </SidebarProvider>
                </BookingProvider>
              </InvoiceProvider>
            </SeriesProvider>
          </InventoryProvider>
        </CustomerProvider>
      </SettingsProvider>
  );
}
