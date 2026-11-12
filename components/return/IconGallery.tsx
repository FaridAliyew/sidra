import type { ComponentType } from "react";
import * as Icons from "@/components/Icons"; // ikon faylının real yolu

export default function IconGalleryPage() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
        gap: 16,
        padding: 24,
      }}
    >
      {Object.entries(Icons).map(([name, Comp]) => {
        const Component = Comp as ComponentType<any>;
        return (
          <div
            key={name}
            style={{
              border: "1px solid #ddd",
              borderRadius: 8,
              padding: 12,
              textAlign: "center",
            }}
          >
            <Component width={32} height={32} />
            <div style={{ fontSize: 12, marginTop: 8 }}>{name}</div>
          </div>
        );
      })}
    </div>
  );
}