import Hero from "@/components/account/Hero";
import { Sidebar, TabletTabs } from "@/components/account/Sidebar";
import { BottomNav, MobileProfileLink } from "@/components/account/MobileChrome";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { TopBar } from "@/components/layout/TopBar";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar />
      <Header />
      <Hero />
      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-start gap-8">
          <Sidebar />
          <main className="min-w-0 flex-1 space-y-4">
            <MobileProfileLink />
            <TabletTabs />
            {children}
          </main>
        </div>
      </div>
      <Footer />
      <BottomNav />
    </>
  );
}