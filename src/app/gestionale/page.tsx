import QRCode from "qrcode";
import { baseMenu } from "@/data/menu";
import { site } from "@/data/site";
import { Gestione } from "./Gestione";

/** QR del cartello (senza bordo: il bordo bianco è il cartello stesso). */
async function qr(text: string) {
  return QRCode.toString(text, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#1a1410", light: "#0000" },
  });
}

export default async function GestionePage() {
  const menuUrl = `${site.url}/menu`;
  const reviewUrl = site.social.googleReviews;
  const categories = baseMenu.map((c) => ({
    id: c.id,
    title: c.title.it,
    items: c.items.map((i) => ({ id: i.id, name: i.name.it })),
  }));

  return (
    <Gestione
      categories={categories}
      qr={{
        menu: {
          url: menuUrl,
          label: menuUrl.replace(/^https?:\/\/(www\.)?/, ""),
          svg: await qr(menuUrl),
        },
        review: reviewUrl ? { url: reviewUrl, svg: await qr(reviewUrl) } : null,
      }}
      phone={site.contacts.phoneDisplay}
    />
  );
}
