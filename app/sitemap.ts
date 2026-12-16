import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { services } from "@/lib/services";
import { posts } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  // Фиксированная дата последнего изменения контента — осознанно, не new Date():
  // «всегда сегодня» в lastmod обесценивает сигнал для поисковых систем.
  // Обновлять при реальных изменениях страниц.
  const lastmod = new Date("2026-11-02");
  // 19.11.2026: on-page главной (title/H1) + новые страницы кластера «разработка сайтов»
  const onPageLastmod = new Date("2026-11-19");
  const clusterLastmod = new Date("2026-11-19");
  const clusterSlugs = new Set([
    "razrabotka-saitov",
    "sozdanie-sajtov",
    "razrabotka-sajtov-v-minske",
    "razrabotka-sajtov-na-cms",
    "zakazat-sajt",
  ]);
  // USCA-кейс: собственная дата последнего изменения
  const uscaLastmod = new Date("2026-10-27");
  // Блог-хаб обновлён при добавлении статей 2026-12-16 (ремонт сайта, ИИ-агент с записью)
  const blogHubLastmod = new Date("2026-12-16");

  return [
    {
      // Без завершающего слэша — ровно та форма, что отдаёт canonical главной.
      url: SITE_URL,
      lastModified: onPageLastmod,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/uslugi`,
      lastModified: onPageLastmod,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...services.map((s) => ({
      url: `${SITE_URL}/uslugi/${s.slug}`,
      lastModified:
        s.cluster === "USCA" ? uscaLastmod : clusterSlugs.has(s.slug) ? clusterLastmod : lastmod,
      changeFrequency: "monthly" as const,
      priority: s.cluster === "USCA" ? 0.85 : 0.8,
    })),
    // Страницы доверия/навигации (Фаза 3: C2/C4/C5/C6)
    {
      url: `${SITE_URL}/ceny`,
      lastModified: lastmod,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/cases`,
      lastModified: lastmod,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: lastmod,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/contacts`,
      lastModified: lastmod,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Блог: список + статьи (кластер E, НЧ-трафик)
    {
      url: `${SITE_URL}/blog`,
      lastModified: blogHubLastmod,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    // /privacy — noindex, в sitemap не включается
  ];
}
