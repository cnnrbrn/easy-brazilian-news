import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';

import { SidebarMenuButton } from '@/components/ui/sidebar';

// index.html sets the starting class; this only flips it and remembers the choice.
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // Storage can be blocked; the toggle still works for this visit.
    }
    setDark(next);
  }

  const label = dark ? 'Light mode' : 'Dark mode';

  return (
    <SidebarMenuButton onClick={toggle} tooltip={label}>
      {dark ? <Sun /> : <Moon />}
      <span>{label}</span>
    </SidebarMenuButton>
  );
}
