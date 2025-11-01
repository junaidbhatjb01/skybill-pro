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
import { useAuth, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { doc } from 'firebase/firestore';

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

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user: authUser, isUserLoading: isAuthLoading } = useUser();
  const auth = useAuth();
  const { toast } = useToast();
  const firestore = useFirestore();

  const userRoleQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    // The agencyId is the user's UID at the top level.
    // The staff document ID is also the user's UID.
    return doc(firestore, `agencies/${authUser.uid}/staff_accounts/${authUser.uid}`);
  }, [firestore, authUser]);

  const { data: userWithRole, isLoading: isRoleLoading } = useDoc(userRoleQuery);

  const isLoading = isAuthLoading || (authUser && isRoleLoading);

  useEffect(() => {
    // Wait until loading is complete before running any checks
    if (isLoading) return;
    
    // If not loading and there is no user, redirect to login
    if (!authUser) {
      router.push('/login');
      return;
    }
    
    // If user is logged in but their role document doesn't exist (e.g., failed signup)
    // or they somehow get past that, we do a basic role check.
    if (authUser && !userWithRole) {
      // Don't redirect immediately, could be a race condition.
      // But if the path is an admin-only path, we can deny access.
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
      return;
    }
    
    // If user and role are loaded, perform role-based access control
    if (userWithRole) {
        const isAdmin = userWithRole.role === 'admin';
        if (!isAdmin) {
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
    }
  }, [authUser, userWithRole, isLoading, router, pathname, toast]);

  const navItems = useMemo(() => {
    if (userWithRole?.role === 'admin') {
      return allNavItems;
    }
    return allNavItems.filter(item => !item.adminOnly);
  }, [userWithRole]);

  const bottomNavItems = useMemo(() => {
    if (userWithRole?.role === 'admin') {
      return allBottomNavItems;
    }
    return allBottomNavItems.filter(item => !item.adminOnly);
  }, [userWithRole]);

  const handleLogout = () => {
    auth.signOut();
    router.push('/login');
  }

  if (isLoading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }
  
  if (!authUser) {
      // This is a fallback, useEffect should have already redirected.
      return null;
  }

  return (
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
                      <AvatarImage src={authUser.photoURL ?? "https://picsum.photos/seed/1/100/100"} alt={authUser.displayName ?? 'User'} />
                      <AvatarFallback>{authUser.email?.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="text-left hidden group-data-[state=expanded]:block">
                      <p className="text-sm font-medium">{authUser.displayName ?? 'User'}</p>
                      <p className="text-xs text-muted-foreground">{authUser.email}</p>
                    </div>
                    <ChevronDown className="ml-auto h-4 w-4 hidden group-data-[state=expanded]:block" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mb-2" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{authUser.displayName ?? 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {authUser.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {userWithRole?.role === 'admin' && (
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
  );
}
