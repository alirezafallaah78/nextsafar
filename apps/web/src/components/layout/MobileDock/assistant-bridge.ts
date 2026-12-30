/** پل رویداد برای باز کردن AssistantDrawer موجود در Header بدون شکستن ساختار آن */
export const ASSISTANT_OPEN_EVENT = "ns:assistant:open";

export function openAssistant() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ASSISTANT_OPEN_EVENT));
  }
}