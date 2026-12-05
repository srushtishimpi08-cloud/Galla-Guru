import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  MessageSquare,
  Moon,
  Plus,
  Radar,
  Search,
  Share2,
  ShieldCheck,
  Store,
  Sun,
  Trash2,
  Truck,
} from 'lucide-react';
import { buildSupplierInviteMessage, buildWhatsAppLink } from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  InventoryItem,
  Language,
  ParsedStockDraftItem,
  ShopProfile,
  ShopType,
  Supplier,
  UserRole,
} from '../types/shop.ts';
import { StockSetupModule } from './StockSetupModule.tsx';
import { StandardFooter } from './StandardFooter.tsx';

export interface SetupCompletionPayload {
  profile: Omit<ShopProfile, 'id' | 'syncVersion' | 'createdAt' | 'updatedAt'>;
  inventory: InventoryItem[];
  suppliers: Supplier[];
}

export interface SupplierSetupPayload {
  name: string;
  phone: string;
  warehouseAddress: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  itemsSupplied: string[];
}

interface ShopSetupWizardProps {
  language: Language;
  theme?: 'light' | 'dark';
  lockedRole?: UserRole;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme?: () => void;
  onCompleteSetup: (payload: SetupCompletionPayload) => void;
  onCompleteSupplierSetup?: (payload: SupplierSetupPayload) => void;
  onLaunchInstantDemo: (shopType: ShopType) => void;
  onGoogleSignIn?: () => Promise<void>;
  onBackToAuth?: () => void;
  initialVerifiedUser?: { ownerName?: string; ownerPhone?: string; skipStep1?: boolean };
  authBusy?: boolean;
}

const DEFAULT_PIN = { lat: 28.5747, lng: 77.1969 };
const DRAFT_KEY = 'gg_onboarding_draft_v1';

interface OnboardingDraft {
  step: 1 | 2 | 3 | 4 | 5 | 6;
  ownerName: string;
  ownerPhone: string;
  otpVerified: boolean;
  shopName: string;
  address: string;
  shopPhone: string;
  placeId: string;
  pin: { lat: number; lng: number };
  manualMode: boolean;
  shopType: ShopType;
  draftItems: ParsedStockDraftItem[];
  draftSuppliers: Supplier[];
}

function loadDraft(): Partial<OnboardingDraft> {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw) as Partial<OnboardingDraft>;
  } catch {
    // Ignore storage error
  }
  return {};
}

function useAutocompleteSuggestions(inputString: string) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = inputString.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchError(null);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setSearchError(null);
      try {
        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: sessionTokenRef.current!,
          includedRegionCodes: ['in'],
        };
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (!cancelled) {
          setSuggestions(res.suggestions || []);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSearchError('Could not fetch suggestions right now. You can enter your shop manually below.');
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, inputString]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  return { suggestions, isLoading, searchError, resetSession };
}

interface PlacesAndMapSectionProps {
  language: Language;
  role?: UserRole;
  shopName: string;
  address: string;
  shopPhone: string;
  placeId: string;
  pin: { lat: number; lng: number };
  radiusMeters: number;
  manualMode: boolean;
  onToggleManual: () => void;
  onUpdateFields: (patch: {
    shopName?: string;
    address?: string;
    shopPhone?: string;
    placeId?: string;
    pin?: { lat: number; lng: number };
    radiusMeters?: number;
  }) => void;
}

const RadiusCircleOverlay: React.FC<{
  center: { lat: number; lng: number };
  radiusMeters: number;
}> = ({ center, radiusMeters }) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');

  useEffect(() => {
    if (!map || !mapsLib) return;
    const circle = new mapsLib.Circle({
      map,
      center,
      radius: radiusMeters,
      fillColor: '#1D4ED8',
      fillOpacity: 0.1,
      strokeColor: '#1D4ED8',
      strokeOpacity: 0.45,
      strokeWeight: 1.5,
      clickable: false,
    });
    return () => {
      circle.setMap(null);
    };
  }, [map, mapsLib, center.lat, center.lng, radiusMeters]);

  return null;
};

const PlacesAndMapSection: React.FC<PlacesAndMapSectionProps> = ({
  language,
  role = 'shopkeeper',
  shopName,
  address,
  shopPhone,
  pin,
  radiusMeters,
  manualMode,
  onToggleManual,
  onUpdateFields,
}) => {
  const t = TRANSLATIONS[language];
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [fetchingDetails, setFetchingDetails] = useState(false);

  const { suggestions, isLoading, searchError, resetSession } = useAutocompleteSuggestions(searchQuery);

  const handleSelectSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!placesLib || !suggestion.placePrediction) return;
    setFetchingDetails(true);
    setDropdownOpen(false);
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'nationalPhoneNumber',
          'internationalPhoneNumber',
          'location',
        ],
      });

      const loc = place.location;
      const lat = loc ? loc.lat() : pin.lat;
      const lng = loc ? loc.lng() : pin.lng;
      const rawPhone = (place.nationalPhoneNumber || place.internationalPhoneNumber || '').replace(/\D/g, '');
      const cleanPhone = rawPhone.length >= 10 ? rawPhone.slice(-10) : '';

      onUpdateFields({
        shopName: place.displayName || suggestion.placePrediction.mainText?.text || shopName,
        address: place.formattedAddress || suggestion.placePrediction.text.text || address,
        shopPhone: cleanPhone || shopPhone,
        placeId: place.id || '',
        pin: { lat, lng },
      });
      setSearchQuery(place.displayName || suggestion.placePrediction.text.text || '');
      resetSession();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    } finally {
      setFetchingDetails(false);
    }
  };

  const mapsUnavailable =
    apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE;

  return (
    <div className="space-y-4">
      {!manualMode && (
        <div className="relative">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.searchShopLabel}
            </label>
            <button
              type="button"
              onClick={onToggleManual}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t.shopNotListed}
            </button>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              placeholder={t.searchShopPlaceholder}
              className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {(isLoading || fetchingDetails) && (
              <Loader2 className="w-4 h-4 text-blue-700 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
            )}
          </div>

          {searchError && (
            <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">{searchError}</p>
          )}

          {dropdownOpen && suggestions.length > 0 && (
            <ul className="absolute z-30 mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {suggestions.map((s, idx) => (
                <li key={s.placePrediction?.placeId || idx}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {s.placePrediction?.mainText?.text || s.placePrediction?.text.text}
                      </div>
                      {s.placePrediction?.secondaryText?.text && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {s.placePrediction.secondaryText.text}
                        </div>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {manualMode && (
        <div className="flex items-center justify-between rounded-lg bg-slate-100 dark:bg-slate-800/70 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300">
          <span>{t.dragPinHint}</span>
          <button
            type="button"
            onClick={onToggleManual}
            className="font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 ml-2 cursor-pointer"
          >
            {t.backToSearch}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            {t.shopNameLabel} *
          </label>
          <input
            type="text"
            required
            value={shopName}
            onChange={(e) => onUpdateFields({ shopName: e.target.value })}
            placeholder="e.g. Sharma Kirana Store"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            {t.shopPhoneLabel}
          </label>
          <input
            type="tel"
            maxLength={15}
            value={shopPhone}
            onChange={(e) => onUpdateFields({ shopPhone: e.target.value })}
            placeholder="9876543210"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
          {t.shopAddressLabel} *
        </label>
        <input
          type="text"
          required
          value={address}
          onChange={(e) => onUpdateFields({ address: e.target.value })}
          placeholder="Shop 13, Sarojini Market, New Delhi"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <Radar className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
          <span>{role === 'supplier' ? t.deliveryZoneLabel : t.radiusLabel}</span>
        </span>
        <div className="flex items-center gap-1">
          {(role === 'supplier' ? [2000, 5000, 10000] : [300, 500, 1000, 2000]).map((rad) => (
            <button
              key={rad}
              type="button"
              onClick={() => onUpdateFields({ radiusMeters: rad })}
              className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                radiusMeters === rad
                  ? 'bg-blue-700 text-white font-semibold'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              {rad >= 1000 ? `${rad / 1000}km` : `${rad}m`}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
        {mapsUnavailable ? (
          <div className="h-[220px] flex flex-col items-center justify-center p-4 text-center text-sm text-slate-600 dark:text-slate-400">
            <MapPin className="w-6 h-6 text-slate-400 mb-2" />
            <p>Interactive map preview unavailable right now. Coordinates saved:</p>
            <p className="font-mono text-xs mt-1">
              {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
            </p>
          </div>
        ) : (
          <div style={{ width: '100%', height: '240px' }}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              center={pin}
              defaultZoom={role === 'supplier' ? 12 : 15}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              onClick={(ev) => {
                if (ev.detail.latLng) {
                  onUpdateFields({
                    pin: { lat: ev.detail.latLng.lat, lng: ev.detail.latLng.lng },
                  });
                }
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <RadiusCircleOverlay center={pin} radiusMeters={radiusMeters} />
              <AdvancedMarker
                position={pin}
                draggable
                onDragEnd={(ev) => {
                  if (ev.latLng) {
                    onUpdateFields({
                      pin: { lat: ev.latLng.lat(), lng: ev.latLng.lng() },
                    });
                  }
                }}
              >
                <Pin background="#1D4ED8" borderColor="#1E3A8A" glyphColor="#FFFFFF" />
              </AdvancedMarker>
            </GoogleMap>
          </div>
        )}
        <div className="px-3 py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{t.dragPinHint}</span>
          <span className="font-mono tabular-nums shrink-0 ml-2">
            {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const ShopSetupWizard: React.FC<ShopSetupWizardProps> = ({
  language,
  theme = 'light',
  lockedRole,
  onChangeLanguage,
  onToggleTheme,
  onCompleteSetup,
  onCompleteSupplierSetup,
  onLaunchInstantDemo,
  onGoogleSignIn,
  onBackToAuth,
  initialVerifiedUser,
  authBusy,
}) => {
  const t = TRANSLATIONS[language];
  const initialDraft = useRef<Partial<OnboardingDraft>>(loadDraft());

  const [loginRole, setLoginRole] = useState<UserRole>(lockedRole || 'shopkeeper');
  useEffect(() => {
    if (lockedRole) {
      setLoginRole(lockedRole);
    }
  }, [lockedRole]);
  const [supplierStep, setSupplierStep] = useState<1 | 2>(1);
  const [supplierItemsText, setSupplierItemsText] = useState('Wheat, Rice, Oil, Soap, Biscuits');
  const [supplierRadius, setSupplierRadius] = useState(5000);
  const [shopRadius, setShopRadius] = useState(500);

  const shouldSkipStep1 = Boolean(
    initialVerifiedUser?.skipStep1 &&
      initialVerifiedUser?.ownerPhone &&
      /^\d{10}$/.test(initialVerifiedUser.ownerPhone)
  );

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(
    shouldSkipStep1 ? 2 : initialDraft.current.step || 1
  );
  const [ownerName, setOwnerName] = useState(
    initialVerifiedUser?.ownerName || initialDraft.current.ownerName || ''
  );
  const [ownerPhone, setOwnerPhone] = useState(
    initialVerifiedUser?.ownerPhone || initialDraft.current.ownerPhone || ''
  );
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Demo OTP state
  const [otpRequested, setOtpRequested] = useState(false);
  const [demoOtp] = useState('123456');
  const [otpInput, setOtpInput] = useState('123456');
  const [otpVerified, setOtpVerified] = useState(
    shouldSkipStep1 || Boolean(initialDraft.current.otpVerified)
  );

  // Step 2: Shop location
  const [shopName, setShopName] = useState(initialDraft.current.shopName || '');
  const [address, setAddress] = useState(initialDraft.current.address || '');
  const [shopPhone, setShopPhone] = useState(initialDraft.current.shopPhone || '');
  const [placeId, setPlaceId] = useState(initialDraft.current.placeId || '');
  const [pin, setPin] = useState(initialDraft.current.pin || DEFAULT_PIN);
  const [manualMode, setManualMode] = useState(Boolean(initialDraft.current.manualMode));
  const [step2Error, setStep2Error] = useState<string | null>(null);

  // Step 3: Shop type
  const [shopType, setShopType] = useState<ShopType>(initialDraft.current.shopType || 'kirana');

  // Step 4: Stock setup
  const [draftItems, setDraftItems] = useState<ParsedStockDraftItem[]>(
    initialDraft.current.draftItems || []
  );

  // Step 5: Suppliers
  const [draftSuppliers, setDraftSuppliers] = useState<Supplier[]>(
    initialDraft.current.draftSuppliers || []
  );
  const [supOwnerName, setSupOwnerName] = useState('');
  const [supBusinessName, setSupBusinessName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supItems, setSupItems] = useState('');
  const [supLeadTime, setSupLeadTime] = useState('2 days');
  const [inviteOpenFor, setInviteOpenFor] = useState<Supplier | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  // Auto-save progress to localStorage
  useEffect(() => {
    try {
      const payload: OnboardingDraft = {
        step,
        ownerName,
        ownerPhone,
        otpVerified,
        shopName,
        address,
        shopPhone,
        placeId,
        pin,
        manualMode,
        shopType,
        draftItems,
        draftSuppliers,
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    step,
    ownerName,
    ownerPhone,
    otpVerified,
    shopName,
    address,
    shopPhone,
    placeId,
    pin,
    manualMode,
    shopType,
    draftItems,
    draftSuppliers,
  ]);

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = ownerPhone.replace(/\D/g, '');
    if (!ownerName.trim()) {
      setPhoneError(t.ownerNameLabel);
      return;
    }
    if (!/^\d{10}$/.test(digits)) {
      setPhoneError(t.phoneValidationError);
      return;
    }
    setPhoneError(null);
    setOwnerPhone(digits);
    if (!shopPhone) setShopPhone(digits);

    if (!otpVerified && !otpRequested) {
      setOtpRequested(true);
      return;
    }
    if (!otpVerified) {
      if (otpInput.trim() !== demoOtp) {
        setPhoneError(`Please enter demo code ${demoOtp}`);
        return;
      }
      setOtpVerified(true);
    }
    setStep(2);
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !address.trim()) {
      setStep2Error(`${t.shopNameLabel} & ${t.shopAddressLabel}`);
      return;
    }
    setStep2Error(null);
    setStep(3);
  };

  const handleAddDraftSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const displayBiz = supBusinessName.trim() || supOwnerName.trim();
    if (!displayBiz) return;
    const token = `sup_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newSup: Supplier = {
      id: `sup_${Date.now()}`,
      name: displayBiz,
      businessName: supOwnerName.trim() ? `${displayBiz} (${supOwnerName.trim()})` : displayBiz,
      phone: supPhone.replace(/\D/g, '').slice(0, 10),
      itemsSupplied: supItems
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      typicalDeliveryTime: supLeadTime.trim() || '2 days',
      inviteToken: token,
      connectionStatus: 'Invited',
    };
    setDraftSuppliers((prev) => [...prev, newSup]);
    setSupOwnerName('');
    setSupBusinessName('');
    setSupPhone('');
    setSupItems('');
    setSupLeadTime('2 days');
  };

  const getInviteUrl = (sup: Supplier) => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const token = sup.inviteToken || sup.id;
    return `${base}/?invite=${encodeURIComponent(token)}`;
  };

  const handleCopyInvite = async (sup: Supplier) => {
    try {
      await navigator.clipboard.writeText(getInviteUrl(sup));
      setCopiedId(sup.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleFinishSetup = () => {
    const nowIso = new Date().toISOString();
    const cleanInventory: InventoryItem[] = draftItems
      .filter((d) => d.name.trim().length > 0)
      .map((d, idx) => ({
        id: d.id || `inv_${Date.now()}_${idx}`,
        name: d.name.trim(),
        category: d.category.trim() || 'General',
        quantity: Math.max(0, Number(d.quantity) || 0),
        unit: d.unit,
        size: d.size,
        batchNumber: d.batchNumber,
        expiryDate: d.expiryDate,
        reorderLevel: Math.max(1, Number(d.reorderLevel) || 3),
        costPrice: Math.max(0, Number(d.costPrice) || 0),
        sellingPrice: Math.max(0, Number(d.sellingPrice) || 0),
        supplierName: d.supplierName.trim() || draftSuppliers[0]?.name || 'Direct',
        syncVersion: 1,
        updatedAt: nowIso,
      }));

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }

    onCompleteSetup({
      profile: {
        ownerName: ownerName.trim() || 'Shopkeeper',
        ownerPhone: ownerPhone || '9876543210',
        shopName: shopName.trim() || 'My Shop',
        address: address.trim() || 'Market Road',
        shopPhone: shopPhone.trim() || ownerPhone,
        placeId,
        lat: pin.lat,
        lng: pin.lng,
        radiusMeters: shopRadius,
        shopType,
        language,
        mfaEnabled: false,
      },
      inventory: cleanInventory,
      suppliers: draftSuppliers,
    });
  };

  const stepTitles: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
    1: t.step1Title,
    2: t.step2Title,
    3: t.step3Title,
    4: t.step4Title,
    5: t.step5Title,
    6: t.step6Title,
  };

  return (
    <div className="min-h-screen bg-[#FFF8E7] dark:bg-slate-950 flex flex-col">
      <div className="gg-paithani-strip" />
      <header className="w-full border-b border-amber-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBackToAuth && (
            <button
              type="button"
              onClick={onBackToAuth}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#C1272D] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.backBtn}</span>
            </button>
          )}
          <div className="flex items-center gap-2.5 font-display font-bold text-lg text-[#6E141B] dark:text-amber-100 whitespace-nowrap shrink-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F2A900] to-[#C1272D] text-white flex items-center justify-center">
              <Store className="w-4 h-4" />
            </span>
            <span>{t.appName}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {loginRole === 'shopkeeper' && (
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(DRAFT_KEY);
                } catch {
                  // Ignore
                }
                onLaunchInstantDemo('kirana');
              }}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.instantDemo}
            </button>
          )}

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['en', 'hinglish', 'hi', 'mr'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === code
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {code === 'en' ? 'EN' : code === 'hinglish' ? 'Hinglish' : code === 'hi' ? 'हिंदी' : 'मराठी'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-8">
        <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
          {/* Role Indicator & Step Progress */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            {lockedRole ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 w-fit">
                {loginRole === 'supplier' ? (
                  <Truck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                ) : (
                  <Store className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                )}
                <span>{loginRole === 'supplier' ? t.roleSupplier : t.roleShopkeeper}</span>
              </div>
            ) : (
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
                <button
                  type="button"
                  onClick={() => setLoginRole('shopkeeper')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    loginRole === 'shopkeeper'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>{t.roleShopkeeper}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLoginRole('supplier')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    loginRole === 'supplier'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>{t.roleSupplier}</span>
                </button>
              </div>
            )}

            {loginRole === 'shopkeeper' ? (
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Step {step} of 6 · <span className="text-slate-900 dark:text-slate-100">{stepTitles[step]}</span>
                </span>
                <div className="hidden sm:flex items-center gap-1.5">
                  {([1, 2, 3, 4, 5, 6] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={s > step && !otpVerified}
                      onClick={() => {
                        if (s < step || otpVerified) setStep(s);
                      }}
                      aria-label={`Step ${s}`}
                      className={`h-2 w-6 rounded-full transition-colors cursor-pointer disabled:cursor-default ${
                        s <= step ? 'bg-blue-700' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Distributor Setup · Step {supplierStep} of 2
              </span>
            )}
          </div>

          {/* SUPPLIER 2-STEP LOGIN & WAREHOUSE PIN */}
          {loginRole === 'supplier' && (
            <div className="space-y-6">
              {supplierStep === 1 ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const digits = ownerPhone.replace(/\D/g, '');
                    if (!ownerName.trim() || !/^\d{10}$/.test(digits)) {
                      setPhoneError(t.phoneValidationError);
                      return;
                    }
                    setPhoneError(null);
                    setOwnerPhone(digits);
                    setSupplierStep(2);
                  }}
                  className="space-y-5 max-w-xl mx-auto"
                >
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                      {t.roleSupplier} Sign In
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Connect to neighborhood shops, receive autonomous POs, and push live dispatch invoices.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Distributor / Firm Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Sharma Traders Wholesale"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      {t.ownerPhoneLabel}
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 text-sm font-mono">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={ownerPhone}
                        onChange={(e) => setOwnerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        className="flex-1 px-3.5 py-2.5 rounded-r-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>
                  {phoneError && <p className="text-xs text-red-600 dark:text-red-400">{phoneError}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm cursor-pointer min-h-[44px]"
                    >
                      <span>Next: Pin Warehouse Zone</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {onCompleteSupplierSetup && !lockedRole && (
                      <button
                        type="button"
                        onClick={() =>
                          onCompleteSupplierSetup({
                            name: ownerName.trim() || 'Sharma Traders',
                            phone: ownerPhone || '9811223344',
                            warehouseAddress: 'Okhla Phase II Wholesale Hub, New Delhi',
                            lat: 28.5494,
                            lng: 77.2732,
                            radiusMeters: 5000,
                            itemsSupplied: ['Cooking Oil', 'Soap', 'Biscuits', 'Tea', 'Detergent'],
                          })
                        }
                        className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Instant Supplier Portal Demo
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                      Pin Warehouse & Delivery Zone
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Neighborhood stores within your delivery radius will appear in your live restock risk feed.
                    </p>
                  </div>

                  {mapsApiKey ? (
                    <APIProvider
                      apiKey={mapsApiKey}
                      libraries={['places', 'marker', 'maps']}
                      language={language === 'hinglish' ? 'en' : language}
                      region="IN"
                    >
                      <PlacesAndMapSection
                        language={language}
                        role="supplier"
                        shopName={shopName || ownerName}
                        address={address}
                        shopPhone={shopPhone || ownerPhone}
                        placeId={placeId}
                        pin={pin}
                        radiusMeters={supplierRadius}
                        manualMode={manualMode}
                        onToggleManual={() => setManualMode((v) => !v)}
                        onUpdateFields={(patch) => {
                          if (patch.shopName !== undefined) setShopName(patch.shopName);
                          if (patch.address !== undefined) setAddress(patch.address);
                          if (patch.shopPhone !== undefined) setShopPhone(patch.shopPhone);
                          if (patch.placeId !== undefined) setPlaceId(patch.placeId);
                          if (patch.pin !== undefined) setPin(patch.pin);
                          if (patch.radiusMeters !== undefined) setSupplierRadius(patch.radiusMeters);
                        }}
                      />
                    </APIProvider>
                  ) : (
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Warehouse Address"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
                    />
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Categories / Items Supplied (comma separated)
                    </label>
                    <input
                      type="text"
                      value={supplierItemsText}
                      onChange={(e) => setSupplierItemsText(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSupplierStep(1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.backBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCompleteSupplierSetup?.({
                          name: shopName.trim() || ownerName.trim() || 'Sharma Traders',
                          phone: ownerPhone || '9811223344',
                          warehouseAddress: address.trim() || 'Wholesale Hub, New Delhi',
                          lat: pin.lat,
                          lng: pin.lng,
                          radiusMeters: supplierRadius,
                          itemsSupplied: supplierItemsText.split(',').map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm cursor-pointer min-h-[44px]"
                    >
                      <span>Enter Supplier Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 1: Owner Name, Phone & Demo OTP */}
          {loginRole === 'shopkeeper' && step === 1 && (
            <form onSubmit={handleStep1Submit} className="space-y-5 max-w-xl mx-auto">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t.step1Title}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.step1Subtitle}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.ownerNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder={t.ownerNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.ownerPhoneLabel}
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-sm font-mono">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={ownerPhone}
                    onChange={(e) => {
                      setOwnerPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      setOtpVerified(false);
                    }}
                    placeholder={t.ownerPhonePlaceholder}
                    className="flex-1 px-3.5 py-2.5 rounded-r-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {otpRequested && !otpVerified && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {t.demoOtpTitle}
                    </p>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                      Demo code: {demoOtp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{t.demoOtpSubtitle}</p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-40 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}

              {phoneError && (
                <p className="text-xs text-red-600 dark:text-red-400">{phoneError}</p>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{otpRequested && !otpVerified ? t.verifyOtpBtn : t.nextStep}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onLaunchInstantDemo('kirana')}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer min-h-[44px]"
                >
                  {t.instantDemo}
                </button>
              </div>

              {onGoogleSignIn && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    {t.cloudSyncTitle}
                  </span>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={onGoogleSignIn}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {authBusy ? '...' : t.signInGoogle}
                  </button>
                </div>
              )}
            </form>
          )}

          {/* STEP 2: Find Shop on Google Maps */}
          {loginRole === 'shopkeeper' && step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t.step2Title}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.step2Subtitle}</p>
              </div>

              {mapsApiKey ? (
                <APIProvider
                  apiKey={mapsApiKey}
                  libraries={['places', 'marker', 'maps']}
                  language={language === 'hinglish' ? 'en' : language}
                  region="IN"
                >
                  <PlacesAndMapSection
                    language={language}
                    role="shopkeeper"
                    shopName={shopName}
                    address={address}
                    shopPhone={shopPhone}
                    placeId={placeId}
                    pin={pin}
                    radiusMeters={shopRadius}
                    manualMode={manualMode}
                    onToggleManual={() => setManualMode((v) => !v)}
                    onUpdateFields={(patch) => {
                      if (patch.shopName !== undefined) setShopName(patch.shopName);
                      if (patch.address !== undefined) setAddress(patch.address);
                      if (patch.shopPhone !== undefined) setShopPhone(patch.shopPhone);
                      if (patch.placeId !== undefined) setPlaceId(patch.placeId);
                      if (patch.pin !== undefined) setPin(patch.pin);
                      if (patch.radiusMeters !== undefined) setShopRadius(patch.radiusMeters);
                    }}
                  />
                </APIProvider>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                    Google Maps API key not detected in environment. Enter your shop details manually below.
                  </div>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder={t.shopNameLabel}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.shopAddressLabel}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              )}

              {step2Error && <p className="text-xs text-red-600 dark:text-red-400">{step2Error}</p>}

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{t.nextStep}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Choose Shop Type */}
          {loginRole === 'shopkeeper' && step === 3 && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t.step3Title}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.step3Subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['kirana', 'clothing', 'medical', 'electronics', 'other'] as ShopType[]).map((type) => {
                  const themeHint =
                    type === 'kirana'
                      ? 'Puneri Kirana theme (Kesari & Khata)'
                      : type === 'clothing'
                      ? 'Sleek Paithani theme (Teal & Zari)'
                      : 'Puneri Classic clean theme';
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setShopType(type)}
                      className={`flex items-center justify-between px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        shopType === type
                          ? 'border-amber-600 bg-amber-50/80 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-1 ring-amber-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <span className="block text-sm font-semibold">{t.shopTypes[type]}</span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {themeHint}
                        </span>
                      </div>
                      {shopType === type && <Check className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm cursor-pointer"
                >
                  <span>{t.nextStep}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Set Up Your Stock (Voice, Photo, Manual/Starter) */}
          {loginRole === 'shopkeeper' && step === 4 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t.step4Title}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.step4Subtitle}</p>
              </div>

              <StockSetupModule
                shopType={shopType}
                language={language}
                draftItems={draftItems}
                supplierNames={draftSuppliers.map((s) => s.name)}
                onChangeItems={setDraftItems}
              />

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    {t.skipStepBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm cursor-pointer"
                  >
                    <span>{t.nextStep}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Add Suppliers / Wholesalers + Invite to Galla Guru */}
          {loginRole === 'shopkeeper' && step === 5 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t.step5Title}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.step5Subtitle}</p>
              </div>

              <form
                onSubmit={handleAddDraftSupplier}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={supBusinessName}
                    onChange={(e) => setSupBusinessName(e.target.value)}
                    placeholder="Business name * (e.g. Gupta Wholesale)"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="text"
                    value={supOwnerName}
                    onChange={(e) => setSupOwnerName(e.target.value)}
                    placeholder="Contact person (e.g. Ramesh Gupta)"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="tel"
                    maxLength={10}
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit WhatsApp phone"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={supItems}
                    onChange={(e) => setSupItems(e.target.value)}
                    placeholder="Items supplied (e.g. Wheat, Rice, Oil)"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <input
                    type="text"
                    value={supLeadTime}
                    onChange={(e) => setSupLeadTime(e.target.value)}
                    placeholder="Typical delivery (e.g. 2 days)"
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.addSupplierBtn}</span>
                  </button>
                </div>
              </form>

              {draftSuppliers.length > 0 && (
                <div className="space-y-2.5">
                  {draftSuppliers.map((sup) => (
                    <div
                      key={sup.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                          {sup.businessName || sup.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {sup.phone ? `+91 ${sup.phone} · ` : ''}
                          {sup.typicalDeliveryTime || '2 days'} ·{' '}
                          {sup.itemsSupplied.join(', ') || 'General stock'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInviteOpenFor(sup)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{t.inviteSupplierBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSuppliers((prev) => prev.filter((s) => s.id !== sup.id))
                          }
                          aria-label="Remove supplier"
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(6)}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    {t.skipStepBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(6)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm cursor-pointer"
                  >
                    <span>{t.nextStep}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Confirmation Screen */}
          {loginRole === 'shopkeeper' && step === 6 && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{t.step6Title}</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.step6Subtitle}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Shop profile</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 mt-1">
                    {shopName || 'My Shop'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.shopTypes[shopType]} · +91 {ownerPhone}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Initial stock items</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
                    {draftItems.filter((i) => i.name.trim()).length}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {draftItems.filter((i) => i.name.trim()).length === 0
                      ? 'Starts clean — add stock anytime in Inventory'
                      : 'Ready to track'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Suppliers added</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
                    {draftSuppliers.length}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5" />
                    <span>Invite links generated</span>
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleFinishSetup}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm cursor-pointer min-h-[44px]"
                >
                  <span>{t.goToDashboard}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Invite Share Modal for Step 5 */}
      {inviteOpenFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.inviteSupplierBtn} — {inviteOpenFor.name}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Share this unique link. Your supplier only enters their name & phone number to connect and update deliveries in real time.
            </p>
            <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs font-mono break-all text-slate-800 dark:text-slate-200">
              {getInviteUrl(inviteOpenFor)}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCopyInvite(inviteOpenFor)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedId === inviteOpenFor.id ? t.linkCopiedLabel : t.copyLinkBtn}</span>
              </button>
              <a
                href={buildWhatsAppLink(
                  inviteOpenFor.phone,
                  buildSupplierInviteMessage(
                    inviteOpenFor.name,
                    shopName || 'Our Shop',
                    getInviteUrl(inviteOpenFor),
                    language
                  )
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Share on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setInviteOpenFor(null)}
                className="px-3.5 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Share this invite link via WhatsApp so your supplier logs into their Supplier Dashboard and syncs updates live.
            </p>
          </div>
        </div>
      )}
      <StandardFooter language={language} />
    </div>
  );
};
