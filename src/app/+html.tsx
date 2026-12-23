import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const viewportBackground = '#172c29';
const description = 'Không gian tập trung miễn phí với Pomodoro, âm nền phối nhiều lớp và danh sách công việc.';
const shareImage = 'https://mellow-time.vercel.app/social/mellow-time-card.png';

// Expo Router uses zero safe-area context in its web root. Let WebKit
// apply device insets directly, overriding React Native Web's padding reset.
const viewportCss = `
[data-mellow-viewport] {
  padding-top: env(safe-area-inset-top, 0px) !important;
  padding-left: env(safe-area-inset-left, 0px) !important;
  padding-right: env(safe-area-inset-right, 0px) !important;
}
[data-mellow-viewport="home"],
[data-mellow-viewport="desktop"],
[data-mellow-viewport="focus"] {
  padding-bottom: env(safe-area-inset-bottom, 0px) !important;
}
[data-mellow-layout^="deep-"] {
  backdrop-filter: blur(18px);
}
[data-mellow-focus="active"] [role="button"]:focus-visible {
  outline: 2px solid #fff1d5;
  outline-offset: 3px;
}
[data-mellow-tab-bar="flush"] {
  padding-bottom: calc(4px + env(safe-area-inset-bottom, 0px)) !important;
}
`;
const baseUrl = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');

export default function RootHtml({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="vi" style={{ ...htmlAttributes?.style, backgroundColor: viewportBackground, colorScheme: 'dark' }}>
      <head>
        <meta charSet="utf-8" />
        <title>Mellow Time</title>
        <meta name="description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Mellow Time" />
        <meta property="og:title" content="Mellow Time" />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={shareImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Mellow Time, không gian tập trung" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={viewportBackground} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Mellow Time" />
        <link rel="manifest" href={`${baseUrl}/manifest.webmanifest`} />
        <link rel="apple-touch-icon" href={`${baseUrl}/icons/mellow-apple-180.png`} />
        <link rel="icon" type="image/svg+xml" href={`${baseUrl}/icons/mellow.svg`} />
        <ScrollViewStyleReset />
        <style>{viewportCss}</style>
        {headNodes}
      </head>
      <body {...bodyAttributes} style={{ ...bodyAttributes?.style, backgroundColor: viewportBackground }}>{children}{bodyNodes}</body>
    </html>
  );
}
