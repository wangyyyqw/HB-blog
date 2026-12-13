import useFocusMode from "@/hooks/useFocusMode";
import useShortcut from "@/hooks/useShortcut";
import useTheme from "@/hooks/useTheme";

function Shortcuts() {
  const { theme, setTheme } = useTheme();
  const { focusMode, setFocusMode } = useFocusMode();

  // Update shortcuts to require Shift for uppercase letters
  useShortcut("KeyD", (event) => {
    if (event.shiftKey) {
      setTheme(theme === "dark" ? "light" : "dark");
    }
  });

  useShortcut("KeyF", (event) => {
    if (event.shiftKey) {
      setFocusMode(!focusMode);
    }
  });



  return null;
}

export default Shortcuts;
