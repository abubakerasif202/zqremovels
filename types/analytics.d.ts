interface ZqMeasurementConfig {
  mode: 'legacy' | 'verified_v3' | 'isolated_test' | 'disabled';
  pageType: 'moving' | 'clearance' | 'unknown';
  serviceCategory: 'removals' | 'property_clearance' | null;
  pageRole: string;
  serviceName: string | null;
  isPricingPage: boolean;
  isServicePage: boolean;
  isConfirmationPage: boolean;
  gtmId: string | null;
  gaMeasurementId: string | null;
  metaPixelId: string | null;
  allowedProtocol: string;
  allowedHostnames: string[];
  productionOnly: boolean;
  allowLoopbackHttp: boolean;
}

interface ZqConsentChoice {
  version: 1;
  analytics: boolean;
  advertising: boolean;
  updatedAt: number;
}

interface Window {
  dataLayer?: any[];
  gtag?: (...args: any[]) => void;
  fbq?: (...args: any[]) => void;
  _fbq?: any;
  __zqMeasurementConfig?: Readonly<ZqMeasurementConfig>;
  __zqConsentChoice?: ZqConsentChoice | null;
  __zqAnalyticsReadyPushed?: boolean;
  __zqReadyEventEmittedOnce?: boolean;
  __zqAnalyticsRevoked?: boolean;
  __zqGtmLoaded?: boolean;
  __zqGtmLoadFailed?: boolean;
  __zqGtagLoaded?: boolean;
  __zqGtagLoadFailed?: boolean;
  __zqFormSubmitting?: boolean;
  __zqPricingViewSent?: boolean;
  __zqServiceViewSent?: boolean;
  __zqAcceptedLeads?: Set<string>;
  __zqClearanceAcceptedIds?: Set<string>;
  __analyticsConfig?: {
    gaMeasurementId?: string;
    gtmId?: string;
    metaPixelId?: string;
  };
  [key: `ga-disable-${string}`]: boolean | undefined;
}
