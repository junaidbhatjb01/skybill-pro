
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
  Wallet,
  Loader2,
} from 'lucide-react';
import { AppLogo } from '@/components/app-logo';
import { usePathname, useRouter } from 'next/navigation';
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
import { ExpenseProvider } from '@/context/ExpenseContext';
import { UserProvider, useUsers } from '@/context/UserContext';
import { useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';

const allNavItems = [
  { href: '/dashboard', icon: Home, label: 'Dashboard', adminOnly: false },
  { href: '/book-flight', icon: Plane, label: 'Book a Flight', adminOnly: false },
  { href: '/bookings', icon: Briefcase, label: 'Bookings', adminOnly: false },
  { href: '/invoices', icon: FileText, label: 'Invoices', adminOnly: false },
  { href: '/airfare', icon: Ticket, label: 'Airfare', adminOnly: false },
  { href: '/goods', icon: Package, label: 'Goods', adminOnly: false },
  { href: '/expenses', icon: Wallet, label: 'Expenses', adminOnly: false },
  { href: '/customers', icon: Users, label: 'Customers', adminOnly: false },
  { href: '/reports', icon: BarChart2, label: 'Reports', adminOnly: true },
];

const allBottomNavItems = [
  { href: '/settings', icon: Settings, label: 'Settings', adminOnly: true },
  { href: '/help', icon: LifeBuoy, label: 'Help & Support', adminOnly: false },
];

function NavItem({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string }) {
  const pathname = usePathname();
  const isActive = pathname.startsWith(href) && (href !== '/dashboard' || pathname === '/dashboard');

  return (
    <SidebarMenuItem>
      <Link href={href}>
        <SidebarMenuButton isActive={isActive} tooltip={label}>
          <Icon />
          <span>{label}</span>
        </SidebarMenuButton>
      </Link>
    </SidebarMenuItem>
  );
}

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, logout, isLoading } = useUsers();
  const { toast } = useToast();
  
  useEffect(() => {
    if (!isLoading && !currentUser) {
      router.push('/login');
    }

    if (!isLoading && currentUser?.role === 'staff') {
        const adminRoutes = [...allNavItems, ...allBottomNavItems]
            .filter(item => item.adminOnly)
            .map(item => item.href);

        if (adminRoutes.some(route => pathname.startsWith(route))) {
            toast({
                variant: 'destructive',
                title: 'Access Denied',
                description: 'You do not have permission to view this page.',
            });
            router.push('/dashboard');
        }
    }
  }, [currentUser, isLoading, router, pathname, toast]);

  const navItems = useMemo(() => {
    if (currentUser?.role === 'admin') {
      return allNavItems;
    }
    return allNavItems.filter(item => !item.adminOnly);
  }, [currentUser]);

  const bottomNavItems = useMemo(() => {
    if (currentUser?.role === 'admin') {
      return allBottomNavItems;
    }
    return allBottomNavItems.filter(item => !item.adminOnly);
  }, [currentUser]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  }

  if (isLoading || !currentUser) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  const user = {
    displayName: currentUser.name,
    email: currentUser.email,
    photoURL: 'https://picsum.photos/seed/1/100/100',
  };


  return (
    
      <CustomerProvider>
        <InventoryProvider>
          <SeriesProvider>
            <InvoiceProvider>
              <BookingProvider>
                <ExpenseProvider>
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
                                  <AvatarImage src={user.photoURL ?? "https://picsum.photos/seed/1/100/100"} alt={user.displayName ?? 'User'} />
                                  <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="text-left hidden group-data-[state=expanded]:block">
                                  <p className="text-sm font-medium">{user.displayName ?? 'User'}</p>
                                  <p className="text-xs text-muted-foreground">{user.email}</p>
                                </div>
                                <ChevronDown className="ml-auto h-4 w-4 hidden group-data-[state=expanded]:block" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56 mb-2" align="end" forceMount>
                              <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                  <p className="text-sm font-medium leading-none">{user.displayName ?? 'User'}</p>
                                  <p className="text-xs leading-none text-muted-foreground">
                                    {user.email}
                                  </p>
                                </div>
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {currentUser.role === 'admin' && (
                                <DropdownMenuItem asChild>
                                  <Link href="/settings">
                                    <Settings className="mr-2 h-4 w-4" />
                                    <span>Settings</span>
                                  </Link>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem asChild>
                                <Link href="/help">
                                  <LifeBuoy className="mr-2 h-4 w-4" />
                                  <span>Support</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive focus:text-destructive-foreground">
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Log out</span>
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
                </ExpenseProvider>
              </BookingProvider>
            </InvoiceProvider>
          </SeriesProvider>
        </InventoryProvider>
      </CustomerProvider>
    
  );
}


export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <SettingsProvider>
        <AppLayoutContent>{children}</AppLayoutContent>
      </SettingsProvider>
    </UserProvider>
  )
}
