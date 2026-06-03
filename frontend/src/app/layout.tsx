'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Sprout,
  LayoutDashboard,
  Users,
  MessageSquare,
  Image,
  Database,
  BarChart3,
  Shield,
  LogOut,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  Wheat,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './globals.css';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Users', href: '/users', icon: <Users size={18} /> },
  { label: 'Conversations', href: '/conversations', icon: <MessageSquare size={18} /> },
  { label: 'Image Analysis', href: '/images', icon: <Image size={18} /> },
  { label: 'Memory DB', href: '/memory', icon: <Database size={18} /> },
  { label: 'Groups', href: '/groups', icon: <Users size={18} /> },
  { label: 'Analytics', href: '/analytics', icon: <BarChart3 size={18} /> },
  { label: 'Safety Logs', href: '/safety', icon: <Shield size={18} /> },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isDark, setIsDark] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [user, setUser] = React.useState<any>(null);

  React.useEffect(() => {
    const token = localStorage.getItem('agrifriend_token');
    if (token) {
      setIsAuthenticated(true);
      const userData = localStorage.getItem('agrifriend_user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    }

    const darkMode = localStorage.getItem('agrifriend_dark');
    if (darkMode === 'true') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  React.useEffect(() => {
    if (pathname !== '/login' && pathname !== '/' && !isAuthenticated) {
      router.push('/login');
    }
  }, [pathname, isAuthenticated, router]);

  const toggleDarkMode = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    localStorage.setItem('agrifriend_dark', String(newDark));
    document.documentElement.classList.toggle('dark');
  };

  const handleLogout = () => {
    localStorage.removeItem('agrifriend_token');
    localStorage.removeItem('agrifriend_user');
    setIsAuthenticated(false);
    router.push('/login');
  };

  // Login page should not have sidebar
  if (pathname === '/login' || pathname === '/') {
    return (
      <html lang="en" suppressHydrationWarning>
        <body className="min-h-screen bg-background antialiased">
          {children}
        </body>
      </html>
    );
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background antialiased">
        <div className="flex h-screen overflow-hidden">
          {/* Mobile sidebar backdrop */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside
            className={cn(
              'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-card transition-transform duration-300 lg:static lg:translate-x-0',
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            )}
          >
            {/* Logo */}
            <div className="flex h-16 items-center gap-2 border-b px-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 shadow-lg">
                <Sprout className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">AgriFriend</h1>
                <p className="text-xs text-muted-foreground">Farming AI Assistant</p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1 overflow-y-auto p-4">
              {navItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-primary/10 text-primary shadow-sm'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    )}
                  >
                    <span className={cn(isActive ? 'text-primary' : '')}>{item.icon}</span>
                    <span className="flex-1">{item.label}</span>
                    {item.badge && (
                      <Badge variant="secondary" className="ml-auto text-xs">
                        {item.badge}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Bottom section */}
            <div className="border-t p-4 space-y-2">
              <button
                onClick={toggleDarkMode}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
                <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Top bar (mobile) */}
            <header className="flex h-16 items-center gap-4 border-b bg-card px-6 lg:hidden">
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-muted-foreground hover:text-foreground"
              >
                <Menu size={24} />
              </button>
              <div className="flex items-center gap-2">
                <Sprout className="h-6 w-6 text-primary" />
                <span className="font-bold">AgriFriend</span>
              </div>
            </header>

            {/* Page content */}
            <main className="flex-1 overflow-y-auto bg-background p-6">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
