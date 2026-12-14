import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Text } from "@medusajs/ui";

const VOLTRALoginFooterWidget = () => {
  return (
    <div
      className="mt-4 w-full rounded-lg border px-3.5 py-2.5 text-center"
      style={{
        backgroundColor: "#0F172A",
        borderColor: "#1E293B",
      }}
    >
      <Text size="xsmall" style={{ color: "#94A3B8" }}>
        VOLTRA Australia Local Sandbox · AUD (Incl. 10% GST) · Sydney Warehouse
      </Text>
    </div>
  );
};

export const config = defineWidgetConfig({
  zone: "login.after",
  id: "voltra-login-footer",
});

export default VOLTRALoginFooterWidget;
