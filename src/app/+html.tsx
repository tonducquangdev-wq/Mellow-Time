import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const baseUrl = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');

export default function RootHtml({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="vi">
      <head>
        <meta charSet="utf-8" />
        <title>Mellow Time</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#182e28" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Mellow Time" />
        <link rel="manifest" href={`${baseUrl}/manifest.webmanifest`} />
        <link rel="apple-touch-icon" href={`${baseUrl}/icons/mellow-apple-180.png`} />
        <link rel="icon" type="image/svg+xml" href={`${baseUrl}/icons/mellow.svg`} />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>{children}{bodyNodes}</body>
    </html>
  );
}
