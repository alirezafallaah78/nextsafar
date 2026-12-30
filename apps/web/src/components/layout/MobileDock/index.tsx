"use client";
import { useMobileDock } from "./use-mobile-dock";
import BottomNav from "./BottomNav";
import SupportButton from "./SupportButton";
import ServicesSheet from "./ServicesSheet";
import SupportSheet from "./SupportSheet";

export { MobileDockProvider } from "./MobileDockProvider";

/**
 * MobileDock — UI ناحیه شناور پایین (موبایل < 1024px).
 * باید داخل <MobileDockProvider> رندر شود (در root layout کل اپ را می‌پوشاند).
 */
export default function MobileDock() {
  return (
    <>
      <DockShell />
      <ServicesSheet />
      <SupportSheet />
    </>
  );
}

function DockShell() {
  const { ready, visible, contextOccupied, bookingActive, attachMain, attachContext } = useMobileDock();
  if (!ready) return null;

  return (
    <div className="ns-dock lg:hidden" data-visible={visible ? "true" : "false"}>
      {contextOccupied && !bookingActive && (
        <div className="ns-dock-context" ref={attachContext} />
      )}
      <div className="ns-dock-row">
        <div className="ns-dock-main" ref={attachMain}>
          {!bookingActive && <BottomNav />}
        </div>
        <SupportButton />
      </div>
    </div>
  );
}
