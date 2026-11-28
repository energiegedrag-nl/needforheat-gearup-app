import { Text, useTheme } from '@rneui/themed';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, ScrollView, StyleSheet } from 'react-native';
import RenderHtml, { defaultSystemFonts } from 'react-native-render-html';
import { decode } from 'html-entities';

import RemoteErrorView from './_remoteErrorView';
import RemoteLoadingView from './_remoteLoadingView';

import EnergyBackdrop from '@/components/elements/EnergyBackdrop';
import useLayoutWidth from '@/hooks/useLayoutWidth';
import useOpenManualPage from '@/hooks/useOpenManualPage';
import { originOf, resolveUrl } from '@/lib/manualLinks';
import { splitManualTitle } from '@/lib/manualHtml';
import { BRAND_NAME } from '@/lib/theme';

// The app's fonts must be registered, or RenderHtml drops them and draws headings in the system font, smaller and
// unlike the titles on the other screens.
const SYSTEM_FONTS = [...defaultSystemFonts, 'RobotoRegular', 'RobotoMedium', 'RobotoBold'];

type ManualContentProps = {
  manualUrl?: string;
  languageHeader?: string;
};

export default function ManualContent({ manualUrl = '', languageHeader = '' }: ManualContentProps) {
  const [onLayout, width] = useLayoutWidth();
  const { theme } = useTheme();
  // The manual's HTML in the app's colours, readable in light and dark mode.
  // Headings as the titles on the other screens (RobotoBold, 24 for the page title); fontWeight stays normal because
  // the weight is in the font itself (a bold weight on top would make Android fall back to another font).
  const baseStyle = useMemo(
    () => ({ color: theme.colors.text, fontFamily: 'RobotoRegular', fontSize: 16, lineHeight: 24 }),
    [theme]
  );
  const tagsStyles = useMemo(() => {
    const heading = { color: theme.colors.text, fontFamily: 'RobotoBold', fontWeight: 'normal' as const };
    return {
      a: { color: theme.colors.tint },
      h1: { ...heading, fontSize: 24, lineHeight: 30, marginTop: 16, marginBottom: 8 },
      h2: { ...heading, fontSize: 19, lineHeight: 25, marginTop: 20, marginBottom: 6 },
      h3: { ...heading, fontSize: 16, lineHeight: 22, marginTop: 16, marginBottom: 4 },
      strong: { fontFamily: 'RobotoBold', fontWeight: 'normal' as const },
      b: { fontFamily: 'RobotoBold', fontWeight: 'normal' as const },
    };
  }, [theme]);
  const [pageUrl, setPageUrl] = useState<string>('');
  const openManualPage = useOpenManualPage();
  // Links in a manual are often relative (../../../faq/): they are resolved against the page's final address. Pages
  // on the same server open in the browser in the app's language and light or dark mode, other links as they are.
  const renderersProps = useMemo(
    () => ({
      a: {
        onPress: (_: unknown, href: string) => {
          if (!href) return;
          const base = pageUrl || manualUrl;
          const target = resolveUrl(href, base);
          if (originOf(base) && originOf(target) === originOf(base)) {
            openManualPage(target);
          } else {
            Linking.openURL(target).catch(() => undefined);
          }
        },
      },
    }),
    [pageUrl, manualUrl, openManualPage]
  );
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  // The page title goes into the brand banner, as on the web (FAQ, info, privacy); the rest of the page below it.
  const page = useMemo(() => (htmlContent ? splitManualTitle(htmlContent) : null), [htmlContent]);
  const [error, setError] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (manualUrl) {
      const fetchHtmlContent = async () => {
        try {
          setLoading(true);
          setError(false);

          const headers = new Headers();
          if (languageHeader) {
            headers.append('Accept-Language', languageHeader);
          }

          const response = await fetch(manualUrl, { headers });
          const text = await response.text();
          setPageUrl(response.url || manualUrl);
          const decodedHtml = decode(text);

          setHtmlContent(decodedHtml);
        } catch (e) {
          setError(true);
        } finally {
          setLoading(false);
        }
      };

      fetchHtmlContent();
    }
  }, [manualUrl, languageHeader]);

  return (
    <ScrollView
      style={{ width: '100%', marginLeft: '0%', paddingRight: '0%', paddingLeft: '0%' }}
      contentContainerStyle={{
        alignItems: 'center',
        minHeight: '90%',
        paddingHorizontal: '5%',
      }}
      persistentScrollbar
    >
      {loading ? (
        <RemoteLoadingView />
      ) : error || !page ? (
        <RemoteErrorView />
      ) : (
        <>
          {page.title ? (
            <EnergyBackdrop style={styles.banner}>
              <Text style={styles.bannerBrand}>{BRAND_NAME.toUpperCase()}</Text>
              <Text style={styles.bannerTitle} accessibilityRole="header">
                {page.title}
              </Text>
            </EnergyBackdrop>
          ) : null}
          <RenderHtml
            source={{ html: page.body, baseUrl: pageUrl || manualUrl }}
            contentWidth={width}
            baseStyle={baseStyle}
            tagsStyles={tagsStyles}
            systemFonts={SYSTEM_FONTS}
            renderersProps={renderersProps}
          />
        </>
      )}
    </ScrollView>
  );
}

// The banner of the manual pages on the web (tools/style.css in needforheat-manuals): the brand gradient, the brand
// name small and in capitals, the title large and white below it. The same in light and dark mode.
const styles = StyleSheet.create({
  banner: {
    width: '100%',
    borderRadius: 20,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 22,
  },
  bannerBrand: {
    fontFamily: 'RobotoMedium',
    fontSize: 13,
    letterSpacing: 1,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 6,
  },
  bannerTitle: {
    fontFamily: 'RobotoBlack',
    fontSize: 28,
    lineHeight: 34,
    color: '#FFFFFF',
  },
});
