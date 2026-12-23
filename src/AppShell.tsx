import { cn } from 'cn';
import { EllipsisVerticalIcon, LogOutIcon } from 'lucide-react';
import { Fragment, type ReactElement, type ReactNode } from 'react';
import { ModeToggle, type ModeToggleTexts } from './ModeToggle.tsx';
import { Avatar, AvatarFallback } from './primitives/avatar.tsx';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from './primitives/breadcrumb.tsx';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from './primitives/dropdown-menu.tsx';
import { Separator } from './primitives/separator.tsx';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
    useSidebar
} from './primitives/sidebar.tsx';
import { TooltipProvider } from './primitives/tooltip.tsx';

/** Without `link`, the item is shown disabled (screen not available yet). */
export type ShellNavItem = { label: string; icon: ReactNode; link?: ReactElement; active?: boolean; badge?: ReactNode };

/** The last crumb is the current page. */
export type ShellCrumb = { label: string; link?: ReactElement };

export type ShellUser = { name: string; detail?: string };

/** Supplied by the app in its own language: the library ships no UI text. */
export type ShellTexts = {
    navigation: string;
    otherApps: string;
    logout: string;
    breadcrumb: string;
    toggleMenu: string;
    menuTitle: string;
    menuDescription: string;
    /** Shows the theme button at the end of the header; the app must then be inside a ThemeProvider. */
    theme?: ModeToggleTexts;
};

const initialsOf = (name: string) =>
    name
        .split(/[\s._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('');

function ShellNav({ label, items, className }: { label: string; items: ShellNavItem[]; className?: string }) {
    const { isMobile, setOpenMobile } = useSidebar();
    return (
        <nav aria-label={label} className={className}>
            <SidebarGroup>
                <SidebarGroupContent>
                    <SidebarMenu>
                        {items.map(item => (
                            <SidebarMenuItem key={item.label}>
                                <SidebarMenuButton
                                    tooltip={item.label}
                                    isActive={item.active}
                                    disabled={!item.link}
                                    aria-disabled={!item.link || undefined}
                                    render={item.link}
                                    // On mobile the menu covers the page, so close it once a destination is picked.
                                    onClick={() => isMobile && setOpenMobile(false)}
                                >
                                    {item.icon}
                                    <span>{item.label}</span>
                                </SidebarMenuButton>
                                {item.badge != null && item.badge !== false && (
                                    <SidebarMenuBadge className="-translate-y-1/2 text-muted-foreground peer-data-[size=default]/menu-button:top-1/2">
                                        {item.badge}
                                    </SidebarMenuBadge>
                                )}
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroupContent>
            </SidebarGroup>
        </nav>
    );
}

function ShellUserMenu({ user, onLogout, logoutLabel }: { user: ShellUser; onLogout: () => void; logoutLabel: string }) {
    const { isMobile } = useSidebar();
    const identity = (
        <>
            <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">{initialsOf(user.name)}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight" data-testid="current-user">
                <span className="truncate font-medium">{user.name}</span>
                {user.detail && <span className="truncate text-xs text-muted-foreground">{user.detail}</span>}
            </div>
        </>
    );
    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="aria-expanded:bg-sidebar-accent" />}>
                        {identity}
                        <EllipsisVerticalIcon className="ml-auto" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-56" side={isMobile ? 'bottom' : 'right'} align="end" sideOffset={4}>
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="grid font-normal">
                                <span className="truncate font-medium text-foreground">{user.name}</span>
                                {user.detail && <span className="truncate">{user.detail}</span>}
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={onLogout}>
                            <LogOutIcon />
                            {logoutLabel}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}

function ShellBreadcrumb({ crumbs, label }: { crumbs: ShellCrumb[]; label: string }) {
    return (
        <Breadcrumb className="min-w-0" aria-label={label}>
            <BreadcrumbList className="flex-nowrap">
                {crumbs.map((crumb, i) => (
                    <Fragment key={crumb.label}>
                        {i > 0 && <BreadcrumbSeparator />}
                        <BreadcrumbItem className="min-w-0">
                            {i === crumbs.length - 1 || !crumb.link ? (
                                <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                            ) : (
                                <BreadcrumbLink className="whitespace-nowrap text-muted-foreground" render={crumb.link}>
                                    {crumb.label}
                                </BreadcrumbLink>
                            )}
                        </BreadcrumbItem>
                    </Fragment>
                ))}
            </BreadcrumbList>
        </Breadcrumb>
    );
}

/** App layout: collapsible sidebar, header with breadcrumb, screen content. */
export function AppShell(props: {
    title: string;
    subtitle?: string;
    logo: ReactNode;
    home: ReactElement;
    nav: ShellNavItem[];
    /** Links to other apps, pinned to the bottom of the sidebar. */
    otherApps?: ShellNavItem[];
    /** Rendered below the navigation; hidden when the sidebar is collapsed to icons. */
    sidebar?: ReactNode;
    crumbs: ShellCrumb[];
    headerEnd?: ReactNode;
    user: ShellUser;
    onLogout: () => void;
    /**
     * `flow` (default): the whole page scrolls with the window.
     * `scroll`: the content fills the height under the header and scrolls on its own; header and sidebar stay put.
     */
    content?: 'flow' | 'scroll';
    /** For screens that manage their own padding or height. */
    contentClassName?: string;
    texts: ShellTexts;
    children: ReactNode;
}) {
    const { title, subtitle, logo, home, nav, otherApps, sidebar, crumbs, headerEnd, user, onLogout, content = 'flow', contentClassName, texts, children } = props;
    const scroll = content === 'scroll';
    return (
        <TooltipProvider>
            {/* A fixed-height shell lets the content area take what the header leaves, whatever the header or margins measure. */}
            <SidebarProvider className={cn(scroll && 'h-svh')}>
                <Sidebar variant="inset" collapsible="icon" sheetTitle={texts.menuTitle} sheetDescription={texts.menuDescription}>
                    <SidebarHeader>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton size="lg" render={home}>
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                                        {logo}
                                    </span>
                                    <span className="grid flex-1 leading-tight">
                                        <span className="truncate font-onea text-base font-bold">{title}</span>
                                        {subtitle && <span className="truncate text-xs text-muted-foreground">{subtitle}</span>}
                                    </span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarHeader>
                    <SidebarContent>
                        <ShellNav label={texts.navigation} items={nav} />
                        {sidebar && <div className="flex flex-col group-data-[collapsible=icon]:hidden">{sidebar}</div>}
                        {otherApps && <ShellNav label={texts.otherApps} items={otherApps} className="mt-auto" />}
                    </SidebarContent>
                    <SidebarFooter>
                        <ShellUserMenu user={user} onLogout={onLogout} logoutLabel={texts.logout} />
                    </SidebarFooter>
                    <SidebarRail label={texts.toggleMenu} />
                </Sidebar>
                <SidebarInset className={cn('min-w-0', scroll && 'min-h-0 overflow-hidden')}>
                    <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4 md:rounded-t-xl lg:px-6">
                        <SidebarTrigger className="-ml-1" label={texts.toggleMenu} />
                        <Separator orientation="vertical" className="mx-1 h-4 data-vertical:self-auto" />
                        <ShellBreadcrumb crumbs={crumbs} label={texts.breadcrumb} />
                        {(headerEnd || texts.theme) && (
                            <div className="ml-auto flex shrink-0 items-center gap-2">
                                {headerEnd}
                                {texts.theme && <ModeToggle texts={texts.theme} />}
                            </div>
                        )}
                    </header>
                    <div
                        data-slot="app-shell-content"
                        className={cn('flex flex-1 flex-col gap-4 p-4 lg:p-6', scroll && 'min-h-0 overflow-y-auto', contentClassName)}
                    >
                        {children}
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
