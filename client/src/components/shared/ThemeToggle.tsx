import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import { Button } from "@/components/ui/button";
export function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme);
  const toggle = useThemeStore((state) => state.toggleTheme);
  return <Button type="button" variant="ghost" size="icon" aria-label="Toggle theme" title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} onClick={toggle}>{theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</Button>;
}
