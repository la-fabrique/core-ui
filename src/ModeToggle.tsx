import { cn } from 'cn';
import { MoonIcon, SunIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from './primitives/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from './primitives/dropdown-menu.tsx';
import { isTheme, useTheme } from './ThemeProvider.tsx';

export type ModeToggleTexts = {
    /** Accessible name of the icon button. */
    toggle: string;
    light: ReactNode;
    dark: ReactNode;
    system: ReactNode;
};

/** Icon button opening a menu to choose the light, dark or system theme, inside a ThemeProvider. */
export function ModeToggle({ texts, className, ...props }: Omit<ComponentProps<typeof Button>, 'children'> & { texts: ModeToggleTexts }) {
    const { theme, setTheme } = useTheme();

    function handleValueChange(value: unknown) {
        if (isTheme(value)) {
            setTheme(value);
        }
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger data-slot="mode-toggle" render={<Button variant="ghost" size="icon" aria-label={texts.toggle} className={cn('relative', className)} {...props} />}>
                <SunIcon className="scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
                <MoonIcon className="absolute scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-auto min-w-32" align="end">
                <DropdownMenuRadioGroup value={theme} onValueChange={handleValueChange}>
                    <DropdownMenuRadioItem value="light">{texts.light}</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="dark">{texts.dark}</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system">{texts.system}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
