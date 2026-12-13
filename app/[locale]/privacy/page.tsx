import type { Metadata } from "next";
import { PageCountPreference } from '@/components/analytics/PvuvPageCount';
import Link from "next/link";

import { buildLanguageAlternates, buildLocalizedUrl } from "@/lib/seo";

interface PrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  const isZh = locale === "zh";
  const canonical = buildLocalizedUrl(locale, "/privacy");

  return {
    title: isZh ? "隐私政策 - 武士数独" : "Privacy Policy - Samurai Sudoku",
    description: isZh
      ? "了解武士数独如何处理本地进度、反馈数据、网站分析和广告相关数据。"
      : "Learn how Samurai Sudoku handles local progress, feedback data, site analytics, and advertising-related data.",
    alternates: {
      canonical,
      languages: buildLanguageAlternates("/privacy"),
    },
  };
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale } = await params;
  const isZh = locale === "zh";

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href={`/${locale}`} className="text-sm font-medium text-primary hover:text-primary/80">
        {isZh ? "返回首页" : "Back to home"}
      </Link>

      <h1 className="mt-6 text-4xl font-semibold tracking-tight">
        {isZh ? "隐私政策" : "Privacy Policy"}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {isZh ? "最后更新：2026年12月4日" : "Last updated: December 4, 2026"}
      </p>

      <section className="mt-8 space-y-3" id="page-counts">
        <h2 className="text-2xl font-semibold">{isZh ? '可选页面访问统计' : 'Optional page counts'}</h2>
        <p>{isZh
          ? '本站通过托管服务根据你的 IP 地址估算所在国家或地区，用于决定默认设置。识别为美国、中国香港、日本、澳大利亚、新西兰或印度（印度仅限 UTC 2027 年 5 月 1 日前）时默认开启页面访问统计，其他地区或无法识别时默认关闭。你可以在下方更改此浏览器的设置。选择关闭会清除本地统计标识。「请勿跟踪」、全球隐私控制或本站的分析退出设置均会停用统计。'
          : 'Our hosting provider estimates your country from your IP address to determine the default setting. Page counts are on by default when your country is identified as the United States, Hong Kong, Japan, Australia, New Zealand or India (India only before May 1, 2027 UTC), and off by default elsewhere or when the country is unknown. You can change this browser’s setting below. Turning counting off clears the local counting IDs. Do Not Track, Global Privacy Control, and the site analytics opt-out disable counting.'}</p>
        <p>{isZh
          ? '开启后，选定的公开页面会将页面地址和保存在浏览器中的两个随机标识发送给 PVUV.ai。访客标识有效期为 30 天。若连续 30 分钟没有统计到新页面，会话标识到期。过期标识会在下次统计页面时替换。带查询参数或锚点的页面会跳过。PVUV.ai 会收到 IP 地址与浏览器请求头，以估算地区和评估流量质量。它还可根据 TLS/HTTP 连接特征计算带密钥的哈希值。'
          : 'When counting is on, selected public pages send PVUV.ai the page address and two random IDs stored in this browser. The visitor ID expires after 30 days, and the session ID after 30 minutes without a counted page. Expired IDs are replaced on the next counted page. Pages with a query or fragment are skipped. PVUV.ai receives your IP address and browser headers to estimate your location and assess traffic. It can also compute a keyed hash from TLS/HTTP connection details.'}</p>
        <p className="mt-2"><a href="https://www.pvuv.ai/privacy" rel="noreferrer" className="underline">{isZh ? 'PVUV.ai 隐私政策' : 'PVUV.ai privacy policy'}</a></p>
        <PageCountPreference isZh={isZh} />
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-2xl font-semibold">{isZh ? "我们收集什么" : "What We Collect"}</h2>
        <p className="text-muted-foreground">
          {isZh
            ? "武士数独主要在你的浏览器本地保存游戏进度、计时、候选数字和设置。我们不会要求你注册账户。"
            : "Samurai Sudoku primarily stores puzzle progress, timers, candidates, and settings locally in your browser. We do not require account registration."}
        </p>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-2xl font-semibold">{isZh ? "第三方服务" : "Third-Party Services"}</h2>
        <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
          <li>
            <strong className="text-foreground">Google Analytics</strong>:{" "}
            {isZh
              ? "用于统计页面访问、来源、设备和基本站内行为，帮助我们判断哪些谜题、语言和入口最有用。只有配置站点专属 Measurement ID 时才会加载。"
              : "Used to measure page views, acquisition sources, devices, and basic site behavior so we can understand which puzzles, languages, and entry paths are useful. It loads only when a site-specific Measurement ID is configured."}{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80"
            >
              {isZh ? "Google 隐私权政策" : "Google Privacy Policy"}
            </a>
          </li>
          <li>
            <strong className="text-foreground">Google AdSense / Google Ads</strong>:{" "}
            {isZh
              ? "如果本站启用 Google 广告，Google 及其合作伙伴可能会使用 Cookie 根据你访问本站或其他网站的情况投放广告。你可以在 Google 广告设置中关闭个性化广告。"
              : "If Google ads are enabled on this site, Google and its partners may use cookies to serve ads based on your visits to this site and/or other sites. You can opt out of personalized advertising in Google Ads Settings."}{" "}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80"
            >
              {isZh ? "Google 广告设置" : "Google Ads Settings"}
            </a>
          </li>
          <li>
            <strong className="text-foreground">Microsoft Clarity</strong>:{" "}
            {isZh
              ? "用于热图、会话回放和体验问题分析。默认不使用广告存储，并以受限分析模式运行，避免弹窗打断用户。"
              : "Used for heatmaps, session recordings, and experience diagnostics. It runs by default with ad storage disabled and limited analytics mode, without interrupting visitors with a banner."}{" "}
            <a
              href="https://privacy.microsoft.com/privacystatement"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80"
            >
              {isZh ? "Microsoft 隐私声明" : "Microsoft Privacy Statement"}
            </a>
          </li>
          <li>
            <strong className="text-foreground">Typeform</strong>:{" "}
            {isZh
              ? "用于收集题目反馈、功能建议、问题报告和订阅候补名单。你只有在点击反馈或支持入口时才会打开 Typeform。"
              : "Used to collect puzzle feedback, feature requests, issue reports, and supporter waitlist responses. Typeform opens only when you click a feedback or support entry."}{" "}
            <a
              href="https://www.typeform.com/privacy-policy/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80"
            >
              {isZh ? "Typeform 隐私政策" : "Typeform Privacy Policy"}
            </a>
          </li>
          <li>
            <strong className="text-foreground">PayPal</strong>:{" "}
            {isZh
              ? "用于处理可打印 PDF 题包的一次性付款。付款批准和支付信息由 PayPal 处理；本站服务器仅核验订单号、商品、金额、币种和完成状态，并生成限时下载链接。本站不接收或保存完整银行卡信息。"
              : "Used to process one-time purchases of printable PDF packs. PayPal handles payment approval and payment details; our server verifies only the order ID, product, amount, currency, and completion status before issuing a time-limited download link. We do not receive or store full card details."}{" "}
            <a
              href="https://www.paypal.com/us/legalhub/paypal/privacy-full"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80"
            >
              {isZh ? "PayPal 隐私声明" : "PayPal Privacy Statement"}
            </a>
          </li>
        </ul>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-2xl font-semibold">{isZh ? "数字购买与下载" : "Digital Purchases and Downloads"}</h2>
        <p className="text-muted-foreground">
          {isZh
            ? "自动交付启用后，浏览器会在本地保存订单号和随机恢复密钥，以便刷新页面后重新核验已完成订单。恢复密钥不会发送给 PayPal；下载令牌有有效期，且下载响应不会被浏览器或搜索引擎缓存。自动结账不可用时，本站会暂停付款并引导你联系客服，不会跳转到个人收款页面。"
            : "When automatic delivery is enabled, your browser stores the order ID and a random recovery key locally so a completed order can be verified again after a refresh. The recovery key is not sent to PayPal; download tokens expire, and download responses are not cached or indexed. If automatic checkout is unavailable, payments pause and the site directs you to support instead of a personal payment page."}
        </p>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-2xl font-semibold">{isZh ? "Cookie、广告和分析" : "Cookies, Ads, and Analytics"}</h2>
        <p className="text-muted-foreground">
          {isZh
            ? "Google Analytics 和 Clarity 只用于产品分析。若启用 Google 广告，第三方供应商（包括 Google）可能会使用广告 Cookie 投放、衡量和限制广告。Clarity 默认不使用广告存储，并以受限分析模式帮助我们发现棋盘点击、滚动和加载问题。你可以通过浏览器隐私设置、清除本网站数据或 Google 广告设置来管理相关数据使用。"
            : "Google Analytics and Clarity are used for product analytics. If Google ads are enabled, third-party vendors including Google may use advertising cookies to serve, measure, and limit ads. Clarity keeps ad storage disabled by default and uses limited analytics mode to help us find board-click, scroll, and loading issues. You can use browser privacy controls, clear this site's data, or use Google Ads Settings to manage related data use."}
        </p>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-2xl font-semibold">{isZh ? "联系我们" : "Contact"}</h2>
        <p className="text-muted-foreground">
          {isZh
            ? "隐私或数据相关问题可以发送邮件至 "
            : "For privacy or data questions, email "}
          <a href="mailto:privacy@samuraisudoku.net" className="text-primary hover:text-primary/80">
            privacy@samuraisudoku.net
          </a>
          {isZh ? "。" : "."}
        </p>
      </section>

      <nav
        className="mt-10 border-t pt-6"
        aria-label={isZh ? "隐私政策相关页面" : "Privacy policy related pages"}
      >
        <p className="text-sm text-muted-foreground">
          {isZh
            ? "需要进一步了解本站、联系团队，或继续解题？"
            : "Learn more about the site, contact the team, or continue solving."}
        </p>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
          <Link href={`/${locale}/contact`} className="text-primary hover:text-primary/80">
            {isZh ? "联系与反馈" : "Contact and feedback"}
          </Link>
          <Link href={`/${locale}/about`} className="text-primary hover:text-primary/80">
            {isZh ? "关于武士数独" : "About Samurai Sudoku"}
          </Link>
          <Link href={`/${locale}/terms`} className="text-primary hover:text-primary/80">
            {isZh ? "使用与购买条款" : "Terms of Use and Purchase"}
          </Link>
          <Link href={`/${locale}/games/samurai`} className="text-primary hover:text-primary/80">
            {isZh ? "继续今日谜题" : "Continue today's puzzle"}
          </Link>
        </div>
      </nav>
    </main>
  );
}
