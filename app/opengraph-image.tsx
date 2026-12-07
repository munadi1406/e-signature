import { ImageResponse } from "next/og";

export default async function opengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAFAFA",
          padding: "60px 80px",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* Top Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              backgroundColor: "#09090B",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FAFAFA",
              fontSize: "24px",
              fontWeight: "bold",
            }}
          >
            QR
          </div>
          <span style={{ fontSize: "28px", fontWeight: "bold", color: "#09090B", letterSpacing: "-0.5px" }}>
            QR Sign
          </span>
        </div>

        {/* Center Content */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "800px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              backgroundColor: "#ECFDF5",
              color: "#047857",
              padding: "6px 14px",
              borderRadius: "9999px",
              fontSize: "15px",
              fontWeight: "600",
            }}
          >
            <span
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "16px",
                height: "16px",
                backgroundColor: "#047857",
                color: "#FAFAFA",
                borderRadius: "50%",
                fontSize: "12px",
                lineHeight: 1,
              }}
            >
              ✓
            </span>
            Sistem Tanda Tangan Elektronik &amp; Verifikasi QR
          </div>
          <h1
            style={{
              fontSize: "56px",
              fontWeight: "800",
              color: "#09090B",
              lineHeight: 1.1,
              letterSpacing: "-1.5px",
              margin: 0,
            }}
          >
            Tanda tangani dokumen, verifikasi dengan sekali scan.
          </h1>
          <p
            style={{
              fontSize: "22px",
              color: "#52525B",
              lineHeight: 1.4,
              margin: 0,
            }}
          >
            PDF & DOCX, tanpa akun, integritas aman dengan hash SHA-256 dan link permanen.
          </p>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #E4E4E7", paddingTop: "24px" }}>
          <span style={{ fontSize: "16px", color: "#71717A", fontWeight: "500" }}>
            qr-sign.vercel.app
          </span>
          <span style={{ fontSize: "16px", color: "#09090B", fontWeight: "600" }}>
            Gratis & Terbuka
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
