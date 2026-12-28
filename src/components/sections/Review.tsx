import { ExternalLink, Star } from "lucide-react";
import { site } from "@/data/site";
import { getDictionary } from "@/i18n/server";
import { Rich } from "@/i18n/Rich";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import styles from "./Review.module.scss";

/** Invito a lasciare una recensione su Google. */
export async function Review() {
  const link = site.social.googleReviews;
  if (!link) return null;
  const dict = await getDictionary();
  const t = dict.review;

  return (
    <section className={styles.section} aria-labelledby="review-title">
      <div className="container">
        <Reveal className={styles.card}>
          <div className={styles.stars} aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} />
            ))}
          </div>
          <div className={styles.copy}>
            <span className={styles.eyebrow}>{t.eyebrow}</span>
            <h2 id="review-title">
              <Rich text={t.title} />
            </h2>
            <p>{t.text}</p>
          </div>
          <Button href={link} size="lg" iconRight={<ExternalLink />}>
            {t.button}
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
