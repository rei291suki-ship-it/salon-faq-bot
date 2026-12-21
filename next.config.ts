import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // トップページ（/）を開いたら、管理画面へ移動させる
  // （この住所を開くのはオーナーだけで、お客さんはLINEだけでやりとりするため）
  // permanent: false … 「一時的な移動」にしておく。将来トップページを作りたくなったら、ここを消すだけで戻せる
  redirects() {
    return [{ source: "/", destination: "/admin", permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
