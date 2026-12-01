
import { RouterProvider } from "react-router-dom";
import { router } from "@/app/router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Direction } from "radix-ui";
import InstallPrompt from "@/features/pwa/components/InstallPrompt";
import { useLanguage } from "@/hooks/useLanguage";

const queryClient = new QueryClient();
function App() {
  // Radix (menus, popovers, selects, tooltips…) reads the direction from here, not from <html dir>
  const { dir } = useLanguage();

  return (
    <Direction.DirectionProvider dir={dir}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <InstallPrompt />
      </QueryClientProvider>
    </Direction.DirectionProvider>
  );
}

export default App;
