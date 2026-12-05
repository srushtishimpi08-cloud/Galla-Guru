import type { Language, ShopType } from '../types/shop.ts';

export interface Translations {
  appName: string;
  chooseLanguageTitle: string;
  chooseLanguageSubtitle: string;
  continueBtn: string;
  step1Title: string;
  step1Subtitle: string;
  ownerNameLabel: string;
  ownerNamePlaceholder: string;
  ownerPhoneLabel: string;
  ownerPhonePlaceholder: string;
  phoneValidationError: string;
  demoOtpTitle: string;
  demoOtpSubtitle: string;
  verifyOtpBtn: string;
  nextStep: string;
  instantDemo: string;
  step2Title: string;
  step2Subtitle: string;
  searchShopLabel: string;
  searchShopPlaceholder: string;
  shopNotListed: string;
  backToSearch: string;
  shopNameLabel: string;
  shopAddressLabel: string;
  shopPhoneLabel: string;
  shopTypeLabel: string;
  step3Title: string;
  step3Subtitle: string;
  step4Title: string;
  step4Subtitle: string;
  step5Title: string;
  step5Subtitle: string;
  step6Title: string;
  step6Subtitle: string;
  skipStepBtn: string;
  voiceSetupTitle: string;
  voiceSetupPrompt: string;
  photoSetupTitle: string;
  photoSetupHint: string;
  photoEstimateBanner: string;
  manualSetupTitle: string;
  starterChecklistLabel: string;
  inviteSupplierBtn: string;
  copyLinkBtn: string;
  linkCopiedLabel: string;
  openSupplierPortalBtn: string;
  pasteMessageTitle: string;
  pasteMessagePlaceholder: string;
  parseMessageBtn: string;
  applyUpdateBtn: string;
  supplierPortalTitle: string;
  supplierConnectTitle: string;
  dragPinHint: string;
  goToDashboard: string;
  backBtn: string;
  navDashboard: string;
  navSales: string;
  navInventory: string;
  navSuppliers: string;
  navAssistant: string;
  navSettings: string;
  alertsTitle: string;
  alertsEmpty: string;
  smartAdviceTitle: string;
  actionReorder: string;
  actionMessageSupplier: string;
  actionMarkReceived: string;
  actionReviewProposal: string;
  actionOpenChat: string;
  actionVerifyIncoming: string;
  actionOrderSubstitute: string;
  actionDismiss: string;
  kpiTodayEarnings: string;
  kpiThisWeek: string;
  kpiVsLastWeek: string;
  kpiThisMonth: string;
  kpiExpenses: string;
  kpiProfit: string;
  kpiCustomers: string;
  repeatLabel: string;
  upiAnalyticsTitle: string;
  salesTrendTitle: string;
  busiestHoursTitle: string;
  bestDaysTitle: string;
  stockSummaryTitle: string;
  lowStockLabel: string;
  outOfStockLabel: string;
  healthyLabel: string;
  upcomingDeliveriesTitle: string;
  viewAll: string;
  uploadUpiTitle: string;
  uploadCsvBtn: string;
  uploadImagePdfBtn: string;
  loadDemoDataBtn: string;
  totalSalesLabel: string;
  averageBillLabel: string;
  repeatCustomersLabel: string;
  addExpenseTitle: string;
  expenseCategoryLabel: string;
  expenseAmountLabel: string;
  expenseNoteLabel: string;
  saveExpenseBtn: string;
  explainNumbersBtn: string;
  searchInventoryPlaceholder: string;
  filterAll: string;
  addItemBtn: string;
  colItem: string;
  colCategory: string;
  colQuantity: string;
  colReorder: string;
  colCost: string;
  colSelling: string;
  colSupplier: string;
  colStatus: string;
  colActions: string;
  recordSaleBtn: string;
  suppliersTab: string;
  deliveriesTab: string;
  timelineView: string;
  tableView: string;
  addOrderBtn: string;
  addSupplierBtn: string;
  markDeliveredBtn: string;
  whatsappBtn: string;
  overdueLabel: string;
  pendingLabel: string;
  confirmedLabel: string;
  packedLabel: string;
  outForDeliveryLabel: string;
  dispatchedLabel: string;
  deliveredLabel: string;
  delayedLabel: string;
  counterProposedLabel: string;
  guruTitle: string;
  guruSubtitle: string;
  guruPlaceholder: string;
  sendBtn: string;
  speakPrompt: string;
  listeningLabel: string;
  readAloudBtn: string;
  undoBtn: string;
  undoneLabel: string;
  settingsTitle: string;
  appearanceLabel: string;
  lightMode: string;
  darkMode: string;
  notificationsLabel: string;
  enableNotifications: string;
  notificationsEnabled: string;
  cloudSyncTitle: string;
  signInGoogle: string;
  signOut: string;
  logoutBtn: string;
  mfaTitle: string;
  mfaEnableBtn: string;
  mfaVerifyPrompt: string;
  offlineBanner: string;
  installAppBtn: string;
  resetDemoBtn: string;
  shopkeeperPortalLabel: string;
  supplierPortalLabel: string;
  autonomousAgentsTitle: string;
  incomingStockTitle: string;
  growthMissionsTitle: string;
  khataRiskTitle: string;
  scanNeighborhoodBtn: string;
  verifyIncomingBtn: string;
  deliveryZoneLabel: string;
  radiusLabel: string;
  roleShopkeeper: string;
  roleSupplier: string;
  incomingPoFeedTitle: string;
  autoDraftedLabel: string;
  oneTapConfirm: string;
  oneTapPacked: string;
  oneTapOutForDelivery: string;
  oneTapDelay24: string;
  predictedRestockTitle: string;
  proactiveOfferBtn: string;
  verifyStockInBtn: string;
  orderBackupPoBtn: string;
  agentActivityTitle: string;
  puneriTagline: string;
  puneriLoadingText: string;
  greetingPrefix: string;
  salesProtectedLabel: string;
  salesProtectedFormulaHint: string;
  cardNotificationsTitle: string;
  cardInventoryTitle: string;
  cardDeliveriesTitle: string;
  cardWholesalerReqTitle: string;
  arrivingTodayLabel: string;
  postponedLabel: string;
  preponedLabel: string;
  sendStockRequestBtn: string;
  quickRequestPlaceholder: string;
  guruThreeTipsTitle: string;
  previewThemeLabel: string;
  navFeatures: string;
  navHowItWorks: string;
  loginBtn: string;
  getStartedBtn: string;
  tryDemoBtn: string;
  demoAsShopkeeper: string;
  demoAsSupplier: string;
  sampleDataBadge: string;
  sampleDataBannerDetail: string;
  clearSampleDataBtn: string;
  loadSampleDataBtn: string;
  authLoginTitle: string;
  authLoginSubtitle: string;
  authSignupTitle: string;
  authSignupSubtitle: string;
  continueWithGoogle: string;
  continueAsGuestDemo: string;
  authOrDivider: string;
  switchToSignup: string;
  switchToLogin: string;
  backToHome: string;
  roleSelectorTitle: string;
  roleShopkeeperCard: string;
  roleSupplierCard: string;
  roleShopkeeperDesc: string;
  roleSupplierDesc: string;
  navNotebook: string;
  addNoteBtn: string;
  notebookTitle: string;
  notebookSubtitle: string;
  notebookPlaceholder: string;
  notebookVoiceBtn: string;
  parseNoteBtn: string;
  saveNoteBtn: string;
  savingNoteLabel: string;
  addDatePrompt: string;
  remindersTitle: string;
  noRemindersYet: string;
  plainNotesTitle: string;
  reminderStatusUpcoming: string;
  reminderStatusToday: string;
  reminderStatusDone: string;
  reminderStatusMissed: string;
  addToGoogleCalBtn: string;
  snoozeOneDayBtn: string;
  callSupplierBtn: string;
  markNoteDoneBtn: string;
  markNoteReceivedBtn: string;
  enableReminderNotifBtn: string;
  reminderNotifExplainer: string;
  connectedShopsTitle: string;
  shopTypes: Record<ShopType, string>;
  samplePrompts: string[];
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'Galla Guru',
    chooseLanguageTitle: 'Choose your language',
    chooseLanguageSubtitle: 'Select the language for your shop dashboard, alerts, and voice assistant.',
    continueBtn: 'Continue',
    step1Title: 'Owner details',
    step1Subtitle: 'Quick shopkeeper or supplier sign-in — no password required.',
    ownerNameLabel: 'Owner / contact name',
    ownerNamePlaceholder: 'e.g. Rajesh Kulkarni',
    ownerPhoneLabel: 'Mobile number (10 digits)',
    ownerPhonePlaceholder: '9876543210',
    phoneValidationError: 'Please enter a valid 10-digit mobile number.',
    demoOtpTitle: 'Enter Demo OTP',
    demoOtpSubtitle: 'Use the 4-digit code shown below to confirm your phone.',
    verifyOtpBtn: 'Verify & Continue',
    nextStep: 'Continue',
    instantDemo: 'Load Sample Kirana Store',
    step2Title: 'Pin your location',
    step2Subtitle: 'Search on Google Maps or drop a pin for hyperlocal AI demand & delivery intelligence.',
    searchShopLabel: 'Search shop or warehouse name',
    searchShopPlaceholder: 'e.g. Shop 13, Sarojini Market or Sharma Kirana',
    shopNotListed: "My business isn't listed",
    backToSearch: 'Search listed places instead',
    shopNameLabel: 'Shop / agency name',
    shopAddressLabel: 'Full address',
    shopPhoneLabel: 'Business phone (optional)',
    shopTypeLabel: 'Shop type',
    step3Title: 'Choose your shop type',
    step3Subtitle: 'This tailors starter items, units, and clothing/kirana options.',
    step4Title: 'Set up your stock',
    step4Subtitle: 'Use Voice, Photo/PDF Invoice Scan, Manual Quick-Add, or combine all three.',
    step5Title: 'Add suppliers & wholesalers',
    step5Subtitle: 'Add regular distributors and share an invite link for live two-way PO & invoice sync.',
    step6Title: 'Review & launch dashboard',
    step6Subtitle: 'Summary of your pinned store, initial stock items, and connected suppliers.',
    skipStepBtn: 'Skip for now',
    voiceSetupTitle: 'Speak your stock',
    voiceSetupPrompt: 'Tell me what you sell and how much you have.',
    photoSetupTitle: 'Invoice & Shelf Vision',
    photoSetupHint: 'Upload wholesale bills (PDF/Image) or shelf photos — extracts items, batch & expiry.',
    photoEstimateBanner: 'Review extracted items, batch numbers, and expiry dates before saving.',
    manualSetupTitle: 'Quick Add & Starter List',
    starterChecklistLabel: 'Tick items you stock to add them right away:',
    inviteSupplierBtn: 'Invite to Galla Guru',
    copyLinkBtn: 'Copy invite link',
    linkCopiedLabel: 'Copied',
    openSupplierPortalBtn: 'Supplier Portal',
    pasteMessageTitle: 'Paste a supplier message (WhatsApp / SMS)',
    pasteMessagePlaceholder: 'Paste any message like: "Maal 2 din late aayega" or "Wheat 50 kg kal sham tak"',
    parseMessageBtn: 'Extract update',
    applyUpdateBtn: 'Apply update',
    supplierPortalTitle: 'Supplier & Wholesaler Portal',
    supplierConnectTitle: 'Connect to Shop on Galla Guru',
    dragPinHint: 'Drag the pin or click on the map to set your exact storefront or warehouse.',
    goToDashboard: 'Go to dashboard',
    backBtn: 'Back',
    navDashboard: 'Dashboard',
    navSales: 'Sales (UPI)',
    navInventory: 'Inventory',
    navSuppliers: 'Suppliers & POs',
    navAssistant: 'Guru Growth AI',
    navSettings: 'Settings',
    alertsTitle: 'Live Alerts & Sync Feed',
    alertsEmpty: 'Everything is in order. No pending alerts right now.',
    smartAdviceTitle: 'Autonomous Guru Brief',
    actionReorder: 'Auto-Draft PO',
    actionMessageSupplier: 'Message supplier',
    actionMarkReceived: 'Mark received',
    actionReviewProposal: 'Review proposal',
    actionOpenChat: 'Order chat',
    actionVerifyIncoming: 'Verify & Stock In',
    actionOrderSubstitute: 'Order Backup',
    actionDismiss: 'Dismiss',
    kpiTodayEarnings: "Today's earnings",
    kpiThisWeek: 'This week',
    kpiVsLastWeek: 'vs last week',
    kpiThisMonth: "This month's revenue",
    kpiExpenses: 'Estimated expenses',
    kpiProfit: 'Estimated profit',
    kpiCustomers: 'Customers',
    repeatLabel: 'repeat',
    upiAnalyticsTitle: 'UPI & Sales Analytics',
    salesTrendTitle: 'Sales trend',
    busiestHoursTitle: 'Busiest hours (Day × Hour)',
    bestDaysTitle: 'Best days',
    stockSummaryTitle: 'Stock summary',
    lowStockLabel: 'Low stock',
    outOfStockLabel: 'Out of stock',
    healthyLabel: 'Healthy',
    upcomingDeliveriesTitle: 'Active POs & Deliveries',
    viewAll: 'View all',
    uploadUpiTitle: 'UPI & POS Stream Ingestion',
    uploadCsvBtn: 'Upload CSV',
    uploadImagePdfBtn: 'Upload Screenshot / PDF',
    loadDemoDataBtn: 'Load 3-month demo data',
    totalSalesLabel: 'Total sales',
    averageBillLabel: 'Average bill',
    repeatCustomersLabel: 'Repeat customers',
    addExpenseTitle: 'Add expense or supplier payment',
    expenseCategoryLabel: 'Category',
    expenseAmountLabel: 'Amount (₹)',
    expenseNoteLabel: 'Note',
    saveExpenseBtn: 'Save expense',
    explainNumbersBtn: 'Explain my numbers',
    searchInventoryPlaceholder: 'Search item, batch, category, or supplier...',
    filterAll: 'All',
    addItemBtn: 'Add item',
    colItem: 'Item',
    colCategory: 'Category',
    colQuantity: 'Stock',
    colReorder: 'Reorder at',
    colCost: 'Cost (₹)',
    colSelling: 'Selling (₹)',
    colSupplier: 'Supplier',
    colStatus: 'Status',
    colActions: 'Actions',
    recordSaleBtn: 'Sell 1',
    suppliersTab: 'Suppliers',
    deliveriesTab: 'Purchase Orders',
    timelineView: 'Timeline',
    tableView: 'Table',
    addOrderBtn: 'New PO',
    addSupplierBtn: 'Add supplier',
    markDeliveredBtn: 'Receive stock',
    whatsappBtn: 'WhatsApp',
    overdueLabel: 'Overdue',
    pendingLabel: 'Pending',
    confirmedLabel: 'Confirmed',
    packedLabel: 'Packed',
    outForDeliveryLabel: 'Out for Delivery',
    dispatchedLabel: 'Dispatched',
    deliveredLabel: 'Delivered',
    delayedLabel: 'Delayed',
    counterProposedLabel: 'Counter-Proposed',
    guruTitle: 'Hyperlocal Guru Growth Engine',
    guruSubtitle: 'Google Maps neighborhood intelligence, one-click growth missions, and voice stock ops.',
    guruPlaceholder: 'Ask Guru: "Peak hours mein kya bundle bechein?" or "Nearby demand ke hisab se order banao"',
    sendBtn: 'Send',
    speakPrompt: 'Tap microphone to speak',
    listeningLabel: 'Listening...',
    readAloudBtn: 'Read aloud',
    undoBtn: 'Undo',
    undoneLabel: 'Undone',
    settingsTitle: 'Shop & Portal Settings',
    appearanceLabel: 'Theme',
    lightMode: 'Light',
    darkMode: 'Dark',
    notificationsLabel: 'Stock & delivery alerts',
    enableNotifications: 'Enable browser alerts',
    notificationsEnabled: 'Alerts enabled',
    cloudSyncTitle: 'Cloud Backup & Two-Factor Security',
    signInGoogle: 'Sign in with Google to sync',
    signOut: 'Sign out',
    logoutBtn: 'Log out',
    mfaTitle: 'Two-factor verification (2FA)',
    mfaEnableBtn: 'Enable 2FA code check',
    mfaVerifyPrompt: 'Enter 6-digit authenticator code',
    offlineBanner: 'Offline mode — showing cached shop data. Changes will sync when online.',
    installAppBtn: 'Install app',
    resetDemoBtn: 'Load full demo data (8 suppliers)',
    shopkeeperPortalLabel: 'Shopkeeper Portal',
    supplierPortalLabel: 'Supplier Portal',
    autonomousAgentsTitle: 'Autonomous Agent Activity',
    incomingStockTitle: 'Incoming Stock (Auto-Pushed Invoices)',
    growthMissionsTitle: 'Hyperlocal Growth Missions',
    khataRiskTitle: 'Khatabook Credit Risk & UPI Recovery',
    scanNeighborhoodBtn: 'Run Neighborhood Demand Scan',
    verifyIncomingBtn: 'Verify & Stock In',
    deliveryZoneLabel: 'Delivery Zone',
    radiusLabel: 'Radius',
    roleShopkeeper: 'Shopkeeper',
    roleSupplier: 'Supplier / Wholesaler',
    incomingPoFeedTitle: 'Incoming Purchase Orders',
    autoDraftedLabel: 'Auto-drafted by Agent',
    oneTapConfirm: 'Confirm PO',
    oneTapPacked: 'Packed',
    oneTapOutForDelivery: 'Out for Delivery',
    oneTapDelay24: 'Delay +24h',
    predictedRestockTitle: 'Predicted Neighborhood Restock Alerts',
    proactiveOfferBtn: 'Send Proactive Offer',
    verifyStockInBtn: 'Verify & Stock In',
    orderBackupPoBtn: 'Order Backup PO',
    agentActivityTitle: 'Autonomous Agent Activity',
    puneriTagline: 'तुमचा गल्ला, तुमचा गुरू · Smart Ledger & Supplier Sync',
    puneriLoadingText: 'थांबा जरा, हिशोब लावतोय...',
    greetingPrefix: 'Namaskar',
    salesProtectedLabel: 'Estimated sales protected this month',
    salesProtectedFormulaHint: 'Estimated from stockouts avoided via active/auto-drafted POs plus supplier delays caught before shelves ran dry.',
    cardNotificationsTitle: 'Notifications',
    cardInventoryTitle: 'Inventory Health',
    cardDeliveriesTitle: "Today's Deliveries",
    cardWholesalerReqTitle: 'Wholesaler Stock Request',
    arrivingTodayLabel: 'Arriving Today',
    postponedLabel: 'Postponed / Delayed',
    preponedLabel: 'Preponed / Early',
    sendStockRequestBtn: 'Send Request to Wholesaler',
    quickRequestPlaceholder: 'e.g. 20 kg Wheat & 15 Oil cans urgently',
    guruThreeTipsTitle: 'Guru Advice (3 Smart Tips)',
    previewThemeLabel: 'Store Theme',
    navFeatures: 'Features',
    navHowItWorks: 'How it works',
    loginBtn: 'Login',
    getStartedBtn: 'Get started',
    tryDemoBtn: 'Try the demo',
    demoAsShopkeeper: 'Demo as shopkeeper',
    demoAsSupplier: 'Demo as supplier',
    sampleDataBadge: 'Sample data',
    sampleDataBannerDetail: 'Exploring with sample store records. Your own added items stay saved if you clear sample data.',
    clearSampleDataBtn: 'Clear sample data',
    loadSampleDataBtn: 'Load sample data',
    authLoginTitle: 'Welcome back to Galla Guru',
    authLoginSubtitle: 'Choose your role and sign in with Google or your 10-digit mobile number.',
    authSignupTitle: 'Start your digital galla',
    authSignupSubtitle: 'Pick your account type and get started in under a minute — no password needed.',
    continueWithGoogle: 'Continue with Google',
    continueAsGuestDemo: 'Continue as guest (demo)',
    authOrDivider: 'or use phone number',
    switchToSignup: 'New here? Get started',
    switchToLogin: 'Already set up? Login',
    backToHome: 'Back to home',
    roleSelectorTitle: 'Choose your role',
    roleShopkeeperCard: "I'm a shopkeeper",
    roleSupplierCard: "I'm a supplier",
    roleShopkeeperDesc: 'Track stock, UPI sales, supplier deliveries & reminders.',
    roleSupplierDesc: 'Manage incoming shop orders, dispatch dates & stock alerts.',
    navNotebook: 'Notebook',
    addNoteBtn: 'Add note',
    notebookTitle: 'Shopkeeper Notebook',
    notebookSubtitle: 'Write or speak in English, Hindi or Marathi — Galla Guru turns it into dated reminders & delivery links.',
    notebookPlaceholder: 'e.g. "Gupta ji ka wheat 10 December ko subah aayega" or "Surf Excel kal order karna hai"',
    notebookVoiceBtn: 'Speak note',
    parseNoteBtn: 'Understand & Preview',
    saveNoteBtn: 'Save to Notebook',
    savingNoteLabel: 'Reading note...',
    addDatePrompt: 'No date found in this note. Want to add a date for reminders?',
    remindersTitle: 'Reminders',
    noRemindersYet: 'No dated reminders yet. Write or speak a note above to set one.',
    plainNotesTitle: 'General Notes (No Date)',
    reminderStatusUpcoming: 'Upcoming',
    reminderStatusToday: 'Today',
    reminderStatusDone: 'Done',
    reminderStatusMissed: 'Missed',
    addToGoogleCalBtn: 'Add to Google Calendar',
    snoozeOneDayBtn: 'Snooze 1 day',
    callSupplierBtn: 'Call supplier',
    markNoteDoneBtn: 'Done',
    markNoteReceivedBtn: 'Mark received',
    enableReminderNotifBtn: 'Enable Reminder Alerts',
    reminderNotifExplainer: 'Allow browser alerts so Galla Guru can notify you at 9:00 AM on due dates and a day before deliveries.',
    connectedShopsTitle: 'Connected Shops',
    shopTypes: {
      kirana: 'Kirana / Grocery',
      clothing: 'Clothing / Saree',
      medical: 'Medical / Pharmacy',
      electronics: 'Electronics / Mobile',
      other: 'General / Other',
    },
    samplePrompts: [
      'Aas-paas ke hostels aur offices ke hisab se kaunse naye SKUs stock karun?',
      'Gupta ji ka wheat late hai — backup supplier se order draft karo',
      'Evening peak hours mein slow items kaise push karein?',
      'Overdue khata customers ke liye payment reminders bhejo',
    ],
  },
  hinglish: {
    appName: 'Galla Guru',
    chooseLanguageTitle: 'Apni Bhasha Chunein',
    chooseLanguageSubtitle: 'Dukaan ke dashboard, alerts aur voice assistant ke liye language select karein.',
    continueBtn: 'Aage Badhein',
    step1Title: 'Owner ki Jaankari',
    step1Subtitle: 'Simple login — koi password nahi chahiye.',
    ownerNameLabel: 'Owner / Contact Name',
    ownerNamePlaceholder: 'jaise: Rajesh Kulkarni',
    ownerPhoneLabel: 'Mobile Number (10 digit)',
    ownerPhonePlaceholder: '9876543210',
    phoneValidationError: 'Kripya sahi 10-digit mobile number daalein.',
    demoOtpTitle: 'Demo OTP Daalein',
    demoOtpSubtitle: 'Phone confirm karne ke liye neeche diya 4-digit code daalein.',
    verifyOtpBtn: 'Verify & Aage Badhein',
    nextStep: 'Aage Badhein',
    instantDemo: 'Sample Kirana Store Load Karein',
    step2Title: 'Apni Location Pin Karein',
    step2Subtitle: 'Google Maps par search karein ya pin set karein taaki nearby AI demand samajh sake.',
    searchShopLabel: 'Dukaan ya Godown search karein',
    searchShopPlaceholder: 'jaise: Shop 13, Sarojini Market ya Sharma Kirana',
    shopNotListed: 'Meri dukaan list mein nahi hai',
    backToSearch: 'List mein se search karein',
    shopNameLabel: 'Dukaan / Agency ka naam',
    shopAddressLabel: 'Poora Pata',
    shopPhoneLabel: 'Phone number (optional)',
    shopTypeLabel: 'Dukaan ka type',
    step3Title: 'Dukaan ka Type Chunein',
    step3Subtitle: 'Isse aapki dukaan ke hisab se starter items aur units set honge.',
    step4Title: 'Apna Stock Set Karein',
    step4Subtitle: 'Bolkar (Voice), Bill/Shelf Photo-PDF scan, ya Quick-Add se items daalein.',
    step5Title: 'Suppliers / Wholesalers Jodein',
    step5Subtitle: 'Regular suppliers jodein aur invite link share karein taaki live PO & bill sync ho sake.',
    step6Title: 'Review & Dashboard Kholein',
    step6Subtitle: 'Aapki location, stock items aur connected suppliers ka summary.',
    skipStepBtn: 'Abhi chhodein',
    voiceSetupTitle: 'Bolkar Stock Daalein',
    voiceSetupPrompt: 'Bataiye aap kya bechte hain aur kitna stock hai.',
    photoSetupTitle: 'Bill / Shelf Vision Scan',
    photoSetupHint: 'Wholesale bill (PDF/Photo) ya shelf ki photo upload karein — batch aur expiry khud niklega.',
    photoEstimateBanner: 'Save karne se pehle extracted items, batch aur expiry check kar lein.',
    manualSetupTitle: 'Quick Add & Starter List',
    starterChecklistLabel: 'Jo items aap bechte hain unpar tick karein:',
    inviteSupplierBtn: 'Galla Guru par Invite karein',
    copyLinkBtn: 'Link Copy karein',
    linkCopiedLabel: 'Copied',
    openSupplierPortalBtn: 'Supplier Portal',
    pasteMessageTitle: 'Supplier ka Message Paste karein (WhatsApp / SMS)',
    pasteMessagePlaceholder: 'Message paste karein: "Maal 2 din late aayega" ya "Wheat 50 kg kal sham tak"',
    parseMessageBtn: 'Update Nikalein',
    applyUpdateBtn: 'Update Apply karein',
    supplierPortalTitle: 'Supplier & Wholesaler Portal',
    supplierConnectTitle: 'Galla Guru Dukaan se Judein',
    dragPinHint: 'Pin drag karein ya map par click karke sahi jagah set karein.',
    goToDashboard: 'Dashboard par jaayein',
    backBtn: 'Peeche',
    navDashboard: 'Dashboard',
    navSales: 'Sales (UPI)',
    navInventory: 'Inventory',
    navSuppliers: 'Suppliers & POs',
    navAssistant: 'Guru Growth AI',
    navSettings: 'Settings',
    alertsTitle: 'Live Alerts & Sync Feed',
    alertsEmpty: 'Sab badhiya hai! Abhi koi pending alert nahi hai.',
    smartAdviceTitle: 'Autonomous Guru Brief',
    actionReorder: 'Auto-Draft PO',
    actionMessageSupplier: 'Supplier ko msg',
    actionMarkReceived: 'Maal Mila',
    actionReviewProposal: 'Proposal Dekhein',
    actionOpenChat: 'Order Chat',
    actionVerifyIncoming: 'Verify & Stock In',
    actionOrderSubstitute: 'Backup Order',
    actionDismiss: 'Hatayein',
    kpiTodayEarnings: 'Aaj ki kamai',
    kpiThisWeek: 'Is hafte',
    kpiVsLastWeek: 'pichle hafte se',
    kpiThisMonth: 'Is mahine ki sale',
    kpiExpenses: 'Andazan kharch',
    kpiProfit: 'Andazan munafa',
    kpiCustomers: 'Grahak',
    repeatLabel: 'repeat',
    upiAnalyticsTitle: 'UPI & Sales Analytics',
    salesTrendTitle: 'Sale ka trend',
    busiestHoursTitle: 'Sabse bheed wala time (Day × Hour)',
    bestDaysTitle: 'Sabse ache din',
    stockSummaryTitle: 'Stock Summary',
    lowStockLabel: 'Kam stock',
    outOfStockLabel: 'Stock khatam',
    healthyLabel: 'Paryapt',
    upcomingDeliveriesTitle: 'Active POs & Deliveries',
    viewAll: 'Sab dekhein',
    uploadUpiTitle: 'UPI & POS Stream Ingestion',
    uploadCsvBtn: 'CSV Upload karein',
    uploadImagePdfBtn: 'Screenshot / PDF Upload',
    loadDemoDataBtn: '3-month demo load karein',
    totalSalesLabel: 'Kul bikri',
    averageBillLabel: 'Average bill',
    repeatCustomersLabel: 'Regular grahak',
    addExpenseTitle: 'Kharch ya Supplier Payment jodein',
    expenseCategoryLabel: 'Category',
    expenseAmountLabel: 'Amount (₹)',
    expenseNoteLabel: 'Note',
    saveExpenseBtn: 'Save karein',
    explainNumbersBtn: 'Numbers samjhayein',
    searchInventoryPlaceholder: 'Item, batch, category ya supplier khojein...',
    filterAll: 'Sab',
    addItemBtn: 'Naya item jodein',
    colItem: 'Item',
    colCategory: 'Category',
    colQuantity: 'Stock',
    colReorder: 'Reorder level',
    colCost: 'Cost (₹)',
    colSelling: 'Selling (₹)',
    colSupplier: 'Supplier',
    colStatus: 'Status',
    colActions: 'Actions',
    recordSaleBtn: '1 Bechein',
    suppliersTab: 'Suppliers',
    deliveriesTab: 'Purchase Orders',
    timelineView: 'Timeline',
    tableView: 'Table',
    addOrderBtn: 'Naya PO',
    addSupplierBtn: 'Supplier jodein',
    markDeliveredBtn: 'Stock Receive',
    whatsappBtn: 'WhatsApp',
    overdueLabel: 'Late',
    pendingLabel: 'Pending',
    confirmedLabel: 'Confirmed',
    packedLabel: 'Packed',
    outForDeliveryLabel: 'Out for Delivery',
    dispatchedLabel: 'Dispatched',
    deliveredLabel: 'Delivered',
    delayedLabel: 'Delayed',
    counterProposedLabel: 'Counter-Proposed',
    guruTitle: 'Hyperlocal Guru Growth Engine',
    guruSubtitle: 'Google Maps aas-paas ki demand, 1-click growth missions, aur voice stock operations.',
    guruPlaceholder: 'Puchiye: "Evening peak hours mein kaunsa combo offer chalayein?" ya "20 kg wheat order karo"',
    sendBtn: 'Bhejein',
    speakPrompt: 'Bolne ke liye mic dabayein',
    listeningLabel: 'Sun raha hoon...',
    readAloudBtn: 'Sunayein',
    undoBtn: 'Undo',
    undoneLabel: 'Wapas liya',
    settingsTitle: 'Shop & Portal Settings',
    appearanceLabel: 'Theme',
    lightMode: 'Light',
    darkMode: 'Dark',
    notificationsLabel: 'Stock & delivery alerts',
    enableNotifications: 'Browser alerts chalu karein',
    notificationsEnabled: 'Alerts chalu hain',
    cloudSyncTitle: 'Cloud Backup & 2FA Security',
    signInGoogle: 'Sync ke liye Google Sign In',
    signOut: 'Sign out',
    logoutBtn: 'Log out',
    mfaTitle: 'Two-factor verification (2FA)',
    mfaEnableBtn: '2FA check chalu karein',
    mfaVerifyPrompt: '6-digit code daalein',
    offlineBanner: 'Offline mode — purana cached data dikh raha hai. Online aate hi sync hoga.',
    installAppBtn: 'App install karein',
    resetDemoBtn: 'Poora demo data load karein',
    shopkeeperPortalLabel: 'Shopkeeper Portal',
    supplierPortalLabel: 'Supplier Portal',
    autonomousAgentsTitle: 'Autonomous Agent Activity',
    incomingStockTitle: 'Incoming Stock (Auto-Pushed Bills)',
    growthMissionsTitle: 'Hyperlocal Growth Missions',
    khataRiskTitle: 'Khatabook Credit & UPI Recovery',
    scanNeighborhoodBtn: 'Nearby Demand Scan Chalayein',
    verifyIncomingBtn: 'Verify & Stock In',
    deliveryZoneLabel: 'Delivery Zone',
    radiusLabel: 'Radius',
    roleShopkeeper: 'Shopkeeper',
    roleSupplier: 'Supplier / Wholesaler',
    incomingPoFeedTitle: 'Aane Wale Purchase Orders',
    autoDraftedLabel: 'Agent ne Auto-Draft kiya',
    oneTapConfirm: 'Confirm PO',
    oneTapPacked: 'Packed',
    oneTapOutForDelivery: 'Out for Delivery',
    oneTapDelay24: 'Delay +24h',
    predictedRestockTitle: 'Predicted Neighborhood Restock Alerts',
    proactiveOfferBtn: 'Proactive Offer Bhejein',
    verifyStockInBtn: 'Verify & Stock In',
    orderBackupPoBtn: 'Backup PO Banayein',
    agentActivityTitle: 'Autonomous Agent Activity',
    puneriTagline: 'तुमचा गल्ला, तुमचा गुरू · Smart Dukaan & Supplier Sync',
    puneriLoadingText: 'थांबा जरा, हिशोब लावतोय...',
    greetingPrefix: 'Namaskar',
    salesProtectedLabel: 'Estimated bachayi sale (is mahine)',
    salesProtectedFormulaHint: 'Active/auto-drafted POs se bache stockouts aur samay par pakde gaye supplier delays ka total estimate.',
    cardNotificationsTitle: 'Notifications / Alerts',
    cardInventoryTitle: 'Inventory / Stock Health',
    cardDeliveriesTitle: 'Aaj ki Deliveries',
    cardWholesalerReqTitle: 'Wholesaler Stock Request',
    arrivingTodayLabel: 'Aaj Aane Wali',
    postponedLabel: 'Postponed / Late',
    preponedLabel: 'Preponed / Jaldi',
    sendStockRequestBtn: 'Wholesaler ko Bhejein',
    quickRequestPlaceholder: 'jaise: 20 kg Gehu aur 10 Tel tin bhejo',
    guruThreeTipsTitle: 'Guru Advice (3 Khas Tips)',
    previewThemeLabel: 'Store Theme',
    navFeatures: 'Features',
    navHowItWorks: 'Kaise kaam karta hai',
    loginBtn: 'Login',
    getStartedBtn: 'Shuru karein',
    tryDemoBtn: 'Demo dekhein',
    demoAsShopkeeper: 'Demo as shopkeeper',
    demoAsSupplier: 'Demo as supplier',
    sampleDataBadge: 'Sample data',
    sampleDataBannerDetail: 'Abhi sample dukaan ka data dikh raha hai. Aapka add kiya gaya asli stock clear karne par bhi safe rahega.',
    clearSampleDataBtn: 'Sample data hatayein',
    loadSampleDataBtn: 'Sample data load karein',
    authLoginTitle: 'Galla Guru mein wapas aayein',
    authLoginSubtitle: 'Apna role chunein aur Google ya 10-digit mobile number se login karein.',
    authSignupTitle: 'Apna digital galla shuru karein',
    authSignupSubtitle: 'Apna role chunein aur 1 minute mein shuru karein — koi password nahi.',
    continueWithGoogle: 'Continue with Google',
    continueAsGuestDemo: 'Continue as guest (demo)',
    authOrDivider: 'ya phone number se',
    switchToSignup: 'Naye user hain? Sign up karein',
    switchToLogin: 'Pehle se account hai? Login karein',
    backToHome: 'Home par wapas',
    roleSelectorTitle: 'Apna Role Chunein',
    roleShopkeeperCard: 'Main Shopkeeper hoon',
    roleSupplierCard: 'Main Supplier hoon',
    roleShopkeeperDesc: 'Stock, UPI sales, supplier delivery aur reminders track karein.',
    roleSupplierDesc: 'Dukaanon ke orders, dispatch dates aur stock alerts manage karein.',
    navNotebook: 'Notebook',
    addNoteBtn: 'Note likhein',
    notebookTitle: 'Dukaan Notebook (Vahi)',
    notebookSubtitle: 'English, Hindi ya Marathi mein likhein ya bolein — Galla Guru reminders aur delivery link khud set karega.',
    notebookPlaceholder: 'jaise: "Gupta ji ka wheat 10 December ko subah aayega" ya "Surf Excel kal order karna hai"',
    notebookVoiceBtn: 'Bolkar likhein',
    parseNoteBtn: 'Samjho & Preview Dekho',
    saveNoteBtn: 'Notebook mein Save karein',
    savingNoteLabel: 'Note padh raha hai...',
    addDatePrompt: 'Is note mein koi date nahi mili. Kya reminder ke liye date jodna chahte hain?',
    remindersTitle: 'Reminders',
    noRemindersYet: 'Abhi koi date wala reminder nahi hai. Upar note likhkar ya bolkar set karein.',
    plainNotesTitle: 'General Notes (Bina Date)',
    reminderStatusUpcoming: 'Upcoming',
    reminderStatusToday: 'Aaj (Today)',
    reminderStatusDone: 'Done',
    reminderStatusMissed: 'Chhoot gaya (Missed)',
    addToGoogleCalBtn: 'Google Calendar mein Jodein',
    snoozeOneDayBtn: '1 din aage badhayein',
    callSupplierBtn: 'Supplier ko Call',
    markNoteDoneBtn: 'Done',
    markNoteReceivedBtn: 'Maal mil gaya',
    enableReminderNotifBtn: 'Reminder Alerts Chalu Karein',
    reminderNotifExplainer: 'Browser alerts allow karein taaki Galla Guru aapko subah 9 baje aur delivery se ek din pehle yaad dilaye.',
    connectedShopsTitle: 'Judi Hui Dukaanein',
    shopTypes: {
      kirana: 'Kirana / Grocery',
      clothing: 'Clothing / Saree',
      medical: 'Medical / Pharmacy',
      electronics: 'Electronics / Mobile',
      other: 'General / Other',
    },
    samplePrompts: [
      'Aas-paas ke hostels aur offices ke hisab se kaunse naye SKUs stock karun?',
      'Gupta ji ka wheat late hai — backup supplier se order draft karo',
      'Evening peak hours mein slow items kaise push karein?',
      'Overdue khata customers ke liye UPI payment reminder bhejo',
    ],
  },
  hi: {
    appName: 'गल्ला गुरु',
    chooseLanguageTitle: 'अपनी भाषा चुनें',
    chooseLanguageSubtitle: 'अपने दुकान डैशबोर्ड, अलर्ट और वॉइस असिस्टेंट के लिए भाषा चुनें।',
    continueBtn: 'आगे बढ़ें',
    step1Title: 'दुकानदार की जानकारी',
    step1Subtitle: 'आसान सत्यापन — पासवर्ड की जरूरत नहीं।',
    ownerNameLabel: 'मालिक का नाम',
    ownerNamePlaceholder: 'जैसे: राजेश कुलकर्णी',
    ownerPhoneLabel: 'मोबाइल नंबर (10 अंक)',
    ownerPhonePlaceholder: '9876543210',
    phoneValidationError: 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।',
    demoOtpTitle: 'डेमो OTP दर्ज करें',
    demoOtpSubtitle: 'फोन की पुष्टि के लिए नीचे दिया गया 4-अंकीय कोड दर्ज करें।',
    verifyOtpBtn: 'सत्यापित करें और आगे बढ़ें',
    nextStep: 'आगे बढ़ें',
    instantDemo: 'सैंपल किराना दुकान लोड करें',
    step2Title: 'अपना स्थान पिन करें',
    step2Subtitle: 'Google Maps पर खोजें या नक्शे पर पिन लगाएं ताकि AI आसपास की मांग समझ सके।',
    searchShopLabel: 'दुकान या गोदाम खोजें',
    searchShopPlaceholder: 'जैसे: दुकान 13, सरोजिनी मार्केट या शर्मा किराना',
    shopNotListed: 'मेरी दुकान सूची में नहीं है',
    backToSearch: 'सूची से खोजें',
    shopNameLabel: 'दुकान / एजेंसी का नाम',
    shopAddressLabel: 'पूरा पता',
    shopPhoneLabel: 'दुकान का फोन (वैकल्पिक)',
    shopTypeLabel: 'दुकान का प्रकार',
    step3Title: 'दुकान का प्रकार चुनें',
    step3Subtitle: 'इससे आपकी दुकान के अनुसार शुरुआती आइटम और इकाइयाँ तैयार होंगी।',
    step4Title: 'अपना स्टॉक सेट करें',
    step4Subtitle: 'बोलकर (Voice), बिल/शेल्फ फोटो-PDF स्कैन या मैनुअल तरीके से सामान जोड़ें।',
    step5Title: 'सप्लायर / होलसेलर जोड़ें',
    step5Subtitle: 'नियमित सप्लायर जोड़ें और लाइव PO व बिल सिंक के लिए लिंक साझा करें।',
    step6Title: 'समीक्षा और डैशबोर्ड',
    step6Subtitle: 'आपकी दुकान, स्टॉक आइटम और सप्लायर का सारांश।',
    skipStepBtn: 'अभी छोड़ें',
    voiceSetupTitle: 'बोलकर स्टॉक जोड़ें',
    voiceSetupPrompt: 'बताएं आप क्या बेचते हैं और कितना स्टॉक है।',
    photoSetupTitle: 'बिल और शेल्फ विज़न',
    photoSetupHint: 'होलसेल बिल (PDF/फोटो) या शेल्फ की फोटो चुनें — बैच व एक्सपायरी अपने आप निकलेगी।',
    photoEstimateBanner: 'सहेजने से पहले निकाले गए आइटम, बैच और एक्सपायरी जांच लें।',
    manualSetupTitle: 'त्वरित जोड़ और शुरुआती सूची',
    starterChecklistLabel: 'तुरंत जोड़ने के लिए अपने सामान पर टिक करें:',
    inviteSupplierBtn: 'Galla Guru पर आमंत्रित करें',
    copyLinkBtn: 'लिंक कॉपी करें',
    linkCopiedLabel: 'कॉपी हो गया',
    openSupplierPortalBtn: 'सप्लायर पोर्टल',
    pasteMessageTitle: 'सप्लायर का संदेश पेस्ट करें (WhatsApp / SMS)',
    pasteMessagePlaceholder: 'कोई भी संदेश पेस्ट करें: "Maal 2 din late aayega" या "Wheat 50 kg kal sham tak"',
    parseMessageBtn: 'अपडेट निकालें',
    applyUpdateBtn: 'अपडेट लागू करें',
    supplierPortalTitle: 'सप्लायर और होलसेलर पोर्टल',
    supplierConnectTitle: 'Galla Guru दुकान से जुड़ें',
    dragPinHint: 'सही स्थान सेट करने के लिए पिन को खींचें या नक्शे पर क्लिक करें।',
    goToDashboard: 'डैशबोर्ड पर जाएं',
    backBtn: 'पीछे',
    navDashboard: 'डैशबोर्ड',
    navSales: 'बिक्री (UPI)',
    navInventory: 'स्टॉक (Inventory)',
    navSuppliers: 'सप्लायर और PO',
    navAssistant: 'गुरु ग्रोथ AI',
    navSettings: 'सेटिंग्स',
    alertsTitle: 'लाइव अलर्ट और सिंक फीड',
    alertsEmpty: 'सब कुछ ठीक है। अभी कोई अलर्ट नहीं है।',
    smartAdviceTitle: 'ऑटोनॉमस गुरु संक्षेप',
    actionReorder: 'ऑटो-PO ड्राफ्ट',
    actionMessageSupplier: 'सप्लायर को संदेश',
    actionMarkReceived: 'डिलीवरी मिली',
    actionReviewProposal: 'प्रस्ताव देखें',
    actionOpenChat: 'ऑर्डर चैट',
    actionVerifyIncoming: 'सत्यापित व स्टॉक करें',
    actionOrderSubstitute: 'बैकअप ऑर्डर',
    actionDismiss: 'हटाएं',
    kpiTodayEarnings: 'आज की कमाई',
    kpiThisWeek: 'इस सप्ताह',
    kpiVsLastWeek: 'पिछले सप्ताह से',
    kpiThisMonth: 'इस महीने की कमाई',
    kpiExpenses: 'अनुमानित खर्च',
    kpiProfit: 'अनुमानित मुनाफा',
    kpiCustomers: 'ग्राहक',
    repeatLabel: 'दोहराए ग्राहक',
    upiAnalyticsTitle: 'UPI और बिक्री विश्लेषण',
    salesTrendTitle: 'बिक्री का रुझान',
    busiestHoursTitle: 'सबसे व्यस्त समय (दिन × घंटे)',
    bestDaysTitle: 'सबसे अच्छे दिन',
    stockSummaryTitle: 'स्टॉक सारांश',
    lowStockLabel: 'कम स्टॉक',
    outOfStockLabel: 'स्टॉक खत्म',
    healthyLabel: 'पर्याप्त',
    upcomingDeliveriesTitle: 'सक्रिय PO और डिलीवरी',
    viewAll: 'सभी देखें',
    uploadUpiTitle: 'UPI और POS स्ट्रीम अपलोड',
    uploadCsvBtn: 'CSV अपलोड करें',
    uploadImagePdfBtn: 'स्क्रीनशॉट / PDF अपलोड करें',
    loadDemoDataBtn: '3 महीने का डेमो डेटा लोड करें',
    totalSalesLabel: 'कुल बिक्री',
    averageBillLabel: 'औसत बिल',
    repeatCustomersLabel: 'नियमित ग्राहक',
    addExpenseTitle: 'खर्च या सप्लायर भुगतान जोड़ें',
    expenseCategoryLabel: 'श्रेणी',
    expenseAmountLabel: 'राशि (₹)',
    expenseNoteLabel: 'विवरण',
    saveExpenseBtn: 'खर्च सहेजें',
    explainNumbersBtn: 'मेरे आंकड़े समझाएं',
    searchInventoryPlaceholder: 'सामान, बैच, श्रेणी या सप्लायर खोजें...',
    filterAll: 'सभी',
    addItemBtn: 'नया सामान जोड़ें',
    colItem: 'सामान',
    colCategory: 'श्रेणी',
    colQuantity: 'मात्रा',
    colReorder: 'रीऑर्डर स्तर',
    colCost: 'खरीद (₹)',
    colSelling: 'बिक्री (₹)',
    colSupplier: 'सप्लायर',
    colStatus: 'स्थिति',
    colActions: 'कार्रवाई',
    recordSaleBtn: '1 बेचें',
    suppliersTab: 'सप्लायर',
    deliveriesTab: 'परचेज़ ऑर्डर',
    timelineView: 'टाइमलाइन',
    tableView: 'तालिका',
    addOrderBtn: 'नया PO',
    addSupplierBtn: 'सप्लायर जोड़ें',
    markDeliveredBtn: 'स्टॉक रिसीव करें',
    whatsappBtn: 'WhatsApp',
    overdueLabel: 'लेट',
    pendingLabel: 'बाकी',
    confirmedLabel: 'कन्फर्म',
    packedLabel: 'पैक्ड',
    outForDeliveryLabel: 'डिलीवरी पर',
    dispatchedLabel: 'भेज दिया',
    deliveredLabel: 'डिलीवर हुई',
    delayedLabel: 'विलंबित',
    counterProposedLabel: 'नया प्रस्ताव',
    guruTitle: 'हाइपरलोकल गुरु ग्रोथ इंजन',
    guruSubtitle: 'Google Maps आसपास की मांग, 1-क्लिक ग्रोथ मिशन और वॉइस स्टॉक अपडेट।',
    guruPlaceholder: 'पूछें: "शाम के भीड़ वाले समय में कौनसा कॉम्बो बेचें?" या "20 kg चावल जोड़ो"',
    sendBtn: 'भेजें',
    speakPrompt: 'बोलने के लिए माइक दबाएं',
    listeningLabel: 'सुन रहा हूँ...',
    readAloudBtn: 'सुनें',
    undoBtn: 'पूर्ववत करें',
    undoneLabel: 'वापस लिया गया',
    settingsTitle: 'दुकान और पोर्टल सेटिंग्स',
    appearanceLabel: 'थीम',
    lightMode: 'लाइट',
    darkMode: 'डार्क',
    notificationsLabel: 'स्टॉक और डिलीवरी अलर्ट',
    enableNotifications: 'ब्राउज़र अलर्ट चालू करें',
    notificationsEnabled: 'अलर्ट चालू हैं',
    cloudSyncTitle: 'क्लाउड बैकअप और 2-फैक्टर सुरक्षा',
    signInGoogle: 'सिंक करने के लिए Google से साइन इन करें',
    signOut: 'साइन आउट',
    logoutBtn: 'लॉग आउट',
    mfaTitle: 'दो-चरणीय सत्यापन (2FA)',
    mfaEnableBtn: '2FA कोड सुरक्षा चालू करें',
    mfaVerifyPrompt: '6-अंकीय कोड दर्ज करें',
    offlineBanner: 'ऑफलाइन मोड — कैश किया गया डेटा दिख रहा है। ऑनलाइन होने पर सिंक होगा।',
    installAppBtn: 'ऐप इंस्टॉल करें',
    resetDemoBtn: 'पूरा डेमो डेटा लोड करें (8 सप्लायर)',
    shopkeeperPortalLabel: 'दुकानदार पोर्टल',
    supplierPortalLabel: 'सप्लायर पोर्टल',
    autonomousAgentsTitle: 'ऑटोनॉमस एजेंट गतिविधि',
    incomingStockTitle: 'आने वाला स्टॉक (ऑटो-बिल)',
    growthMissionsTitle: 'लोकल ग्रोथ मिशन',
    khataRiskTitle: 'खाताबुक उधार और UPI रिकवरी',
    scanNeighborhoodBtn: 'आसपास की मांग स्कैन करें',
    verifyIncomingBtn: 'सत्यापित व स्टॉक करें',
    deliveryZoneLabel: 'डिलीवरी ज़ोन',
    radiusLabel: 'दायरा',
    roleShopkeeper: 'दुकानदार',
    roleSupplier: 'सप्लायर / होलसेलर',
    incomingPoFeedTitle: 'आने वाले परचेज़ ऑर्डर',
    autoDraftedLabel: 'एजेंट द्वारा ड्राफ्ट',
    oneTapConfirm: 'कन्फर्म PO',
    oneTapPacked: 'पैक्ड',
    oneTapOutForDelivery: 'डिलीवरी पर',
    oneTapDelay24: '+24 घंटे विलंब',
    predictedRestockTitle: 'आसपास संभावित रीस्टॉक अलर्ट',
    proactiveOfferBtn: 'प्रोएक्टिव ऑफर भेजें',
    verifyStockInBtn: 'सत्यापित व स्टॉक करें',
    orderBackupPoBtn: 'बैकअप PO बनाएं',
    agentActivityTitle: 'ऑटोनॉमस एजेंट गतिविधि',
    puneriTagline: 'तुमचा गल्ला, तुमचा गुरू · स्मार्ट हिसाब और सप्लायर सिंक',
    puneriLoadingText: 'थांबा जरा, हिशोब लावतोय...',
    greetingPrefix: 'नमस्कार',
    salesProtectedLabel: 'इस महीने बचाई गई अनुमानित बिक्री',
    salesProtectedFormulaHint: 'सक्रिय/ऑटो-PO से बचे स्टॉकआउट और समय पर पकड़ी गई सप्लायर देरी का कुल अनुमानित लाभ।',
    cardNotificationsTitle: 'सूचनाएं / अलर्ट',
    cardInventoryTitle: 'साठा / स्टॉक स्थिति',
    cardDeliveriesTitle: 'आज की डिलीवरी',
    cardWholesalerReqTitle: 'होलसेलर माल मांग',
    arrivingTodayLabel: 'आज आने वाली',
    postponedLabel: 'विलंबित / स्थगित',
    preponedLabel: 'जल्दी आने वाली',
    sendStockRequestBtn: 'होलसेलर को ऑर्डर भेजें',
    quickRequestPlaceholder: 'जैसे: 20 किलो गेहूं और 15 तेल के डिब्बे भेजें',
    guruThreeTipsTitle: 'गुरु की 3 खास सलाह',
    previewThemeLabel: 'स्टोर थीम',
    navFeatures: 'विशेषताएं',
    navHowItWorks: 'कैसे काम करता है',
    loginBtn: 'लॉगिन',
    getStartedBtn: 'शुरू करें',
    tryDemoBtn: 'डेमो देखें',
    demoAsShopkeeper: 'दुकानदार डेमो देखें',
    demoAsSupplier: 'सप्लायर डेमो देखें',
    sampleDataBadge: 'सैंपल डेटा',
    sampleDataBannerDetail: 'अभी सैंपल स्टोर डेटा दिख रहा है। आपके द्वारा जोड़ा गया असली स्टॉक हटाने पर भी सुरक्षित रहेगा।',
    clearSampleDataBtn: 'सैंपल डेटा हटाएं',
    loadSampleDataBtn: 'सैंपल डेटा लोड करें',
    authLoginTitle: 'गल्ला गुरु में वापस आएं',
    authLoginSubtitle: 'अपनी भूमिका चुनें और Google या 10 अंकों के मोबाइल नंबर से लॉगिन करें।',
    authSignupTitle: 'अपना डिजिटल गल्ला शुरू करें',
    authSignupSubtitle: 'अपनी भूमिका चुनें और एक मिनट में शुरू करें — पासवर्ड की जरूरत नहीं।',
    continueWithGoogle: 'Google से जारी रखें',
    continueAsGuestDemo: 'गेस्ट के रूप में जारी रखें (डेमो)',
    authOrDivider: 'या मोबाइल नंबर से',
    switchToSignup: 'नए हैं? शुरू करें',
    switchToLogin: 'पहले से खाता है? लॉगिन करें',
    backToHome: 'होम पेज पर जाएं',
    roleSelectorTitle: 'अपनी भूमिका चुनें',
    roleShopkeeperCard: 'मैं दुकानदार हूँ',
    roleSupplierCard: 'मैं सप्लायर हूँ',
    roleShopkeeperDesc: 'स्टॉक, UPI बिक्री, सप्लायर डिलीवरी और रिमाइंडर ट्रैक करें।',
    roleSupplierDesc: 'दुकानों के ऑर्डर, डिस्पैच तारीख और स्टॉक अलर्ट संभालें।',
    navNotebook: 'नोटबुक',
    addNoteBtn: 'नोट जोड़ें',
    notebookTitle: 'दुकान नोटबुक',
    notebookSubtitle: 'हिंदी, मराठी या अंग्रेजी में लिखें या बोलें — गल्ला गुरु अपने आप रिमाइंडर और डिलीवरी लिंक बना देगा।',
    notebookPlaceholder: 'जैसे: "गुप्ता जी का गेहूं 10 दिसंबर को सुबह आएगा" या "सर्फ एक्सेल कल ऑर्डर करना है"',
    notebookVoiceBtn: 'बोलकर लिखें',
    parseNoteBtn: 'समझें और प्रीव्यू देखें',
    saveNoteBtn: 'नोटबुक में सेव करें',
    savingNoteLabel: 'नोट पढ़ा जा रहा है...',
    addDatePrompt: 'इस नोट में कोई तारीख नहीं मिली। क्या रिमाइंडर के लिए तारीख जोड़ना चाहते हैं?',
    remindersTitle: 'रिमाइंडर्स',
    noRemindersYet: 'अभी कोई तारीख वाला रिमाइंडर नहीं है। ऊपर नोट लिखकर या बोलकर सेट करें।',
    plainNotesTitle: 'सामान्य नोट्स (बिना तारीख)',
    reminderStatusUpcoming: 'आने वाला',
    reminderStatusToday: 'आज',
    reminderStatusDone: 'पूरा हुआ',
    reminderStatusMissed: 'छूट गया',
    addToGoogleCalBtn: 'Google Calendar में जोड़ें',
    snoozeOneDayBtn: '1 दिन आगे बढ़ाएं',
    callSupplierBtn: 'सप्लायर को कॉल',
    markNoteDoneBtn: 'पूरा हुआ',
    markNoteReceivedBtn: 'माल मिल गया',
    enableReminderNotifBtn: 'रिमाइंडर अलर्ट चालू करें',
    reminderNotifExplainer: 'ब्राउज़र अलर्ट की अनुमति दें ताकि गल्ला गुरु तय दिन सुबह 9 बजे और डिलीवरी से एक दिन पहले याद दिला सके।',
    connectedShopsTitle: 'जुड़ी हुई दुकानें',
    shopTypes: {
      kirana: 'किराना / जनरल स्टोर',
      clothing: 'कपड़ा / साड़ी',
      medical: 'मेडिकल / फार्मेसी',
      electronics: 'इलेक्ट्रॉनिक्स / मोबाइल',
      other: 'अन्य दुकान',
    },
    samplePrompts: [
      'आसपास के हॉस्टल और ऑफिस के अनुसार कौन से नए सामान रखें?',
      'गुप्ता जी का गेहूं लेट है — दूसरे सप्लायर से ऑर्डर बनाएं',
      'शाम की भीड़ में धीमे बिकने वाले सामान कैसे निकालें?',
      'बकाया खाता ग्राहकों को UPI रिमाइंडर भेजें',
    ],
  },
  mr: {
    appName: 'गल्ला गुरु',
    chooseLanguageTitle: 'तुमची भाषा निवडा',
    chooseLanguageSubtitle: 'तुमच्या दुकानाचे डॅशबोर्ड, अलर्ट आणि व्हॉइस असिस्टंटसाठी भाषा निवडा.',
    continueBtn: 'पुढे जा',
    step1Title: 'दुकानदार माहिती',
    step1Subtitle: 'सोपी पडताळणी — पासवर्डची गरज नाही.',
    ownerNameLabel: 'मालकाचे नाव',
    ownerNamePlaceholder: 'उदा. राजेश कुलकर्णी',
    ownerPhoneLabel: 'मोबाईल नंबर (10 अंक)',
    ownerPhonePlaceholder: '9876543210',
    phoneValidationError: 'कृपया वैध 10 अंकी मोबाईल नंबर टाका.',
    demoOtpTitle: 'डेमो OTP टाका',
    demoOtpSubtitle: 'फोन नंबर पडताळण्यासाठी खालील 4-अंकी कोड टाका.',
    verifyOtpBtn: 'पडताळा आणि पुढे जा',
    nextStep: 'पुढे जा',
    instantDemo: 'नमुना किराणा दुकान लोड करा',
    step2Title: 'तुमचे ठिकाण पिन करा',
    step2Subtitle: 'Google Maps वर शोधा किंवा नकाशावर पिन ठेवा.',
    searchShopLabel: 'दुकानाचे नाव किंवा गोदाम शोधा',
    searchShopPlaceholder: 'उदा. दुकान 13, सरोजिनी मार्केट किंवा शर्मा किराणा',
    shopNotListed: 'माझे दुकान यादीत नाही',
    backToSearch: 'यादीतून शोधा',
    shopNameLabel: 'दुकानाचे / एजन्सीचे नाव',
    shopAddressLabel: 'पूर्ण पत्ता',
    shopPhoneLabel: 'दुकानाचा फोन (ऐच्छिक)',
    shopTypeLabel: 'दुकानाचा प्रकार',
    step3Title: 'दुकानाचा प्रकार निवडा',
    step3Subtitle: 'यानुसार तुमच्या दुकानासाठी सुरुवातीच्या वस्तू तयार होतील.',
    step4Title: 'तुमचा स्टॉक सेट करा',
    step4Subtitle: 'बोलून (Voice), बिल/शेल्फ फोटो-PDF किंवा मॅन्युअल पर्यायाने वस्तू जोडा.',
    step5Title: 'पुरवठादार / होलसेलर जोडा',
    step5Subtitle: 'नेहमीचे पुरवठादार जोडा आणि लाईव्ह PO व बिल सिंकसाठी लिंक शेअर करा.',
    step6Title: 'आढावा आणि डॅशबोर्ड',
    step6Subtitle: 'तुमचे दुकान, वस्तू आणि पुरवठादारांचा सारांश.',
    skipStepBtn: 'आत्तासाठी वगळा',
    voiceSetupTitle: 'बोलून स्टॉक जोडा',
    voiceSetupPrompt: 'तुम्ही काय विकता आणि किती साठा आहे ते सांगा.',
    photoSetupTitle: 'बिल व शेल्फ व्हिजन',
    photoSetupHint: 'होलसेल बिल (PDF/फोटो) किंवा रॅकचा फोटो अपलोड करा — बॅच व एक्सपायरी आपोआप येईल.',
    photoEstimateBanner: 'जतन करण्यापूर्वी वस्तू, बॅच आणि एक्सपायरी तारीख तपासा.',
    manualSetupTitle: 'त्वरित नोंद आणि सुरुवातीची यादी',
    starterChecklistLabel: 'लगेच जोडण्यासाठी वस्तूंवर टिक करा:',
    inviteSupplierBtn: 'Galla Guru वर आमंत्रित करा',
    copyLinkBtn: 'लिंक कॉपी करा',
    linkCopiedLabel: 'कॉपी झाले',
    openSupplierPortalBtn: 'पुरवठादार पोर्टल',
    pasteMessageTitle: 'पुरवठादाराचा संदेश पेस्ट करा (WhatsApp / SMS)',
    pasteMessagePlaceholder: 'कोणताही मेसेज पेस्ट करा: "Maal 2 din late aayega" किंवा "Wheat 50 kg kal sham tak"',
    parseMessageBtn: 'अपडेट काढा',
    applyUpdateBtn: 'अपडेट लागू करा',
    supplierPortalTitle: 'पुरवठादार व होलसेलर पोर्टल',
    supplierConnectTitle: 'Galla Guru दुकानाशी जोडा',
    dragPinHint: 'अचूक ठिकाण ठरवण्यासाठी पिन ड्रॅग करा किंवा नकाशावर क्लिक करा.',
    goToDashboard: 'डॅशबोर्डवर जा',
    backBtn: 'मागे',
    navDashboard: 'डॅशबोर्ड',
    navSales: 'विक्री (UPI)',
    navInventory: 'स्टॉक (Inventory)',
    navSuppliers: 'पुरवठादार व PO',
    navAssistant: 'गुरु ग्रोथ AI',
    navSettings: 'सेटिंग्ज',
    alertsTitle: 'लाईव्ह अलर्ट आणि सिंक फीड',
    alertsEmpty: 'सर्व काही व्यवस्थित आहे. सध्या कोणताही अलर्ट नाही.',
    smartAdviceTitle: 'ऑटोनॉमस गुरु संक्षेप',
    actionReorder: 'ऑटो-PO ड्राफ्ट',
    actionMessageSupplier: 'पुरवठादाराला संदेश',
    actionMarkReceived: 'डिलिव्हरी मिळाली',
    actionReviewProposal: 'प्रस्ताव पहा',
    actionOpenChat: 'ऑर्डर चॅट',
    actionVerifyIncoming: 'तपासा व स्टॉक करा',
    actionOrderSubstitute: 'बॅकअप ऑर्डर',
    actionDismiss: 'काढून टाका',
    kpiTodayEarnings: 'आजची कमाई',
    kpiThisWeek: 'हा आठवडा',
    kpiVsLastWeek: 'मागील आठवड्यापेक्षा',
    kpiThisMonth: 'या महिन्याची कमाई',
    kpiExpenses: 'अंदाजे खर्च',
    kpiProfit: 'अंदाजे नफा',
    kpiCustomers: 'ग्राहक',
    repeatLabel: 'नियमित ग्राहक',
    upiAnalyticsTitle: 'UPI आणि विक्री विश्लेषण',
    salesTrendTitle: 'विक्रीचा कल',
    busiestHoursTitle: 'गर्दीची वेळ (वार × तास)',
    bestDaysTitle: 'सर्वोत्तम दिवस',
    stockSummaryTitle: 'स्टॉक सारांश',
    lowStockLabel: 'कमी स्टॉक',
    outOfStockLabel: 'स्टॉक संपला',
    healthyLabel: 'पुरेसा',
    upcomingDeliveriesTitle: 'सक्रिय PO आणि डिलिव्हरी',
    viewAll: 'सर्व पहा',
    uploadUpiTitle: 'UPI आणि POS स्ट्रीम अपलोड',
    uploadCsvBtn: 'CSV अपलोड करा',
    uploadImagePdfBtn: 'स्क्रीनशॉट / PDF अपलोड करा',
    loadDemoDataBtn: '3 महिन्यांचा डेमो डेटा लोड करा',
    totalSalesLabel: 'एकूण विक्री',
    averageBillLabel: 'सरासरी बिल',
    repeatCustomersLabel: 'नियमित ग्राहक',
    addExpenseTitle: 'खर्च किंवा पुरवठादार पेमेंट जोडा',
    expenseCategoryLabel: 'प्रकार',
    expenseAmountLabel: 'रक्कम (₹)',
    expenseNoteLabel: 'तपशील',
    saveExpenseBtn: 'खर्च जतन करा',
    explainNumbersBtn: 'माझे आकडे समजावून सांगा',
    searchInventoryPlaceholder: 'वस्तू, बॅच, प्रकार किंवा पुरवठादार शोधा...',
    filterAll: 'सर्व',
    addItemBtn: 'नवीन वस्तू जोडा',
    colItem: 'वस्तू',
    colCategory: 'प्रकार',
    colQuantity: 'साठा',
    colReorder: 'रीऑर्डर पातळी',
    colCost: 'खरेदी (₹)',
    colSelling: 'विक्री (₹)',
    colSupplier: 'पुरवठादार',
    colStatus: 'स्थिती',
    colActions: 'कृती',
    recordSaleBtn: '1 विक्री',
    suppliersTab: 'पुरवठादार',
    deliveriesTab: 'परचेस ऑर्डर',
    timelineView: 'टाइमलाइन',
    tableView: 'तक्ता',
    addOrderBtn: 'नवीन PO',
    addSupplierBtn: 'पुरवठादार जोडा',
    markDeliveredBtn: 'स्टॉक स्वीकारा',
    whatsappBtn: 'WhatsApp',
    overdueLabel: 'उशीर झाला',
    pendingLabel: 'प्रलंबित',
    confirmedLabel: 'निश्चित',
    packedLabel: 'पॅक्ड',
    outForDeliveryLabel: 'डिलिव्हरीवर',
    dispatchedLabel: 'रवाना झाले',
    deliveredLabel: 'मिळाली',
    delayedLabel: 'विलंबित',
    counterProposedLabel: 'नवीन प्रस्ताव',
    guruTitle: 'हायपरलोकल गुरु ग्रोथ इंजिन',
    guruSubtitle: 'Google Maps आसपासची मागणी, 1-क्लिक ग्रोथ मिशन आणि व्हॉइस स्टॉक अपडेट.',
    guruPlaceholder: 'विचारा: "संध्याकाळच्या गर्दीत कोणता कॉम्बो द्यावा?" किंवा "20 kg तांदूळ जोडा"',
    sendBtn: 'पाठवा',
    speakPrompt: 'बोलण्यासाठी माइक दाबा',
    listeningLabel: 'ऐकत आहे...',
    readAloudBtn: 'वाचून दाखवा',
    undoBtn: 'पूर्ववत करा',
    undoneLabel: 'पूर्ववत केले',
    settingsTitle: 'दुकान आणि पोर्टल सेटिंग्ज',
    appearanceLabel: 'थीम',
    lightMode: 'लाइट',
    darkMode: 'डार्क',
    notificationsLabel: 'स्टॉक आणि डिलिव्हरी अलर्ट',
    enableNotifications: 'ब्राउझर अलर्ट सुरू करा',
    notificationsEnabled: 'अलर्ट सुरू आहेत',
    cloudSyncTitle: 'क्लाउड बॅकअप आणि 2-फॅक्टर सुरक्षा',
    signInGoogle: 'सिंक करण्यासाठी Google ने साइन इन करा',
    signOut: 'साइन आउट',
    logoutBtn: 'लॉग आउट',
    mfaTitle: 'दोन-टप्प्यांची पडताळणी (2FA)',
    mfaEnableBtn: '2FA कोड सुरक्षा सुरू करा',
    mfaVerifyPrompt: '6-अंकी कोड टाका',
    offlineBanner: 'ऑफलाइन मोड — जतन केलेला डेटा दिसत आहे. ऑनलाइन झाल्यावर सिंक होईल.',
    installAppBtn: 'अ‍ॅप इन्स्टॉल करा',
    resetDemoBtn: 'पूर्ण डेमो डेटा लोड करा (8 पुरवठादार)',
    shopkeeperPortalLabel: 'दुकानदार पोर्टल',
    supplierPortalLabel: 'पुरवठादार पोर्टल',
    autonomousAgentsTitle: 'ऑटोनॉमस एजंट क्रियाकलाप',
    incomingStockTitle: 'येणारा स्टॉक (ऑटो-बिल)',
    growthMissionsTitle: 'लोकल ग्रोथ मिशन',
    khataRiskTitle: 'खाताबुक उधारी व UPI वसुली',
    scanNeighborhoodBtn: 'आसपासची मागणी स्कॅन करा',
    verifyIncomingBtn: 'तपासा व स्टॉक करा',
    deliveryZoneLabel: 'डिलिव्हरी झोन',
    radiusLabel: 'परीघ',
    roleShopkeeper: 'दुकानदार',
    roleSupplier: 'पुरवठादार / होलसेलर',
    incomingPoFeedTitle: 'येणारे परचेस ऑर्डर',
    autoDraftedLabel: 'एजंटने तयार केले',
    oneTapConfirm: 'कन्फर्म PO',
    oneTapPacked: 'पॅक्ड',
    oneTapOutForDelivery: 'डिलिव्हरीवर',
    oneTapDelay24: '+24 तास उशीर',
    predictedRestockTitle: 'परिसरातील संभाव्य रीस्टॉक अलर्ट',
    proactiveOfferBtn: 'प्रोअॅक्टिव्ह ऑफर पाठवा',
    verifyStockInBtn: 'तपासा व स्टॉक करा',
    orderBackupPoBtn: 'बॅकअप PO करा',
    agentActivityTitle: 'ऑटोनॉमस एजंट क्रियाकलाप',
    puneriTagline: 'तुमचा गल्ला, तुमचा गुरू · वही-खात्याविना स्मार्ट व्यवहार',
    puneriLoadingText: 'थांबा जरा, हिशोब लावतोय...',
    greetingPrefix: 'नमस्कार',
    salesProtectedLabel: 'या महिन्यात वाचवलेली अंदाजे विक्री',
    salesProtectedFormulaHint: 'सक्रिय/ऑटो-PO मुळे टळलेला तुटवडा आणि वेळेवर पकडलेल्या उशीरा डिलिव्हरीतून वाचलेले अंदाजे उत्पन्न.',
    cardNotificationsTitle: 'सूचना / अलर्ट्स',
    cardInventoryTitle: 'साठा / स्टॉक स्थिती',
    cardDeliveriesTitle: 'आजची डिलिव्हरी',
    cardWholesalerReqTitle: 'होलसेलर माल मागणी',
    arrivingTodayLabel: 'आज येणारे',
    postponedLabel: 'पुढे ढकललेले / उशिरा',
    preponedLabel: 'लवकर येणारे',
    sendStockRequestBtn: 'होलसेलरला मागणी पाठवा',
    quickRequestPlaceholder: 'उदा. २० किलो गहू आणि १५ लिटर तेल तातडीने पाठवा',
    guruThreeTipsTitle: 'गुरूचा सल्ला (३ खास टिप्स)',
    previewThemeLabel: 'दुकानाची थीम',
    navFeatures: 'वैशिष्ट्ये',
    navHowItWorks: 'हे कसे काम करते',
    loginBtn: 'लॉगिन',
    getStartedBtn: 'सुरू करा',
    tryDemoBtn: 'डेमो पहा',
    demoAsShopkeeper: 'दुकानदार डेमो पहा',
    demoAsSupplier: 'पुरवठादार डेमो पहा',
    sampleDataBadge: 'नमुना डेटा',
    sampleDataBannerDetail: 'सध्या नमुना दुकानाचा डेटा दिसत आहे. तुम्ही स्वतः जोडलेला स्टॉक डेटा साफ केल्यावरही सुरक्षित राहील.',
    clearSampleDataBtn: 'नमुना डेटा काढा',
    loadSampleDataBtn: 'नमुना डेटा लोड करा',
    authLoginTitle: 'गल्ला गुरुमध्ये पुन्हा स्वागत आहे',
    authLoginSubtitle: 'तुमची भूमिका निवडा आणि Google किंवा १०-अंकी मोबाईल नंबर वापरून लॉगिन करा.',
    authSignupTitle: 'तुमचा डिजिटल गल्ला सुरू करा',
    authSignupSubtitle: 'तुमची भूमिका निवडा आणि एका मिनिटात सुरू करा — पासवर्डची गरज नाही.',
    continueWithGoogle: 'Google सह पुढे जा',
    continueAsGuestDemo: 'अतिथी म्हणून पहा (डेमो)',
    authOrDivider: 'किंवा मोबाईल नंबर वापरा',
    switchToSignup: 'नवीन आहात? साइन अप करा',
    switchToLogin: 'आधीच खाते आहे? लॉगिन करा',
    backToHome: 'मुख्य पानावर जा',
    roleSelectorTitle: 'तुमची भूमिका निवडा',
    roleShopkeeperCard: 'मी दुकानदार आहे',
    roleSupplierCard: 'मी पुरवठादार आहे',
    roleShopkeeperDesc: 'स्टॉक, UPI विक्री, पुरवठादार डिलिव्हरी आणि रिमाइंडर्स पहा.',
    roleSupplierDesc: 'दुकानांचे ऑर्डर्स, पाठवण्याच्या तारखा आणि स्टॉक अलर्ट पहा.',
    navNotebook: 'वही',
    addNoteBtn: 'नोंद लिहा',
    notebookTitle: 'दुकानाची वही',
    notebookSubtitle: 'मराठी, हिंदी किंवा इंग्रजीत लिहा किंवा बोला — गल्ला गुरु आपोआप रिमाइंडर आणि डिलिव्हरी लिंक सेट करेल.',
    notebookPlaceholder: 'उदा. "शर्मा ट्रेडर्सला ८ तारखेला पेमेंट करायचं" किंवा "गुप्तांचा गहू १० डिसेंबरला सकाळी येईल"',
    notebookVoiceBtn: 'बोलून लिहा',
    parseNoteBtn: 'समजून घ्या व पहा',
    saveNoteBtn: 'वहीत जतन करा',
    savingNoteLabel: 'नोंद वाचत आहे...',
    addDatePrompt: 'या नोंदीत तारीख सापडली नाही. रिमाइंडरसाठी तारीख जोडायची का?',
    remindersTitle: 'रिमाइंडर्स',
    noRemindersYet: 'अद्याप तारीख असलेला कोणताही रिमाइंडर नाही. वर नोंद लिहा किंवा बोला.',
    plainNotesTitle: 'सामान्य नोंदी (तारीख नसलेल्या)',
    reminderStatusUpcoming: 'येणारे',
    reminderStatusToday: 'आज',
    reminderStatusDone: 'पूर्ण झाले',
    reminderStatusMissed: 'चुकलेले',
    addToGoogleCalBtn: 'Google Calendar मध्ये जोडा',
    snoozeOneDayBtn: '१ दिवस पुढे ढकला',
    callSupplierBtn: 'पुरवठादाराला कॉल',
    markNoteDoneBtn: 'पूर्ण झाले',
    markNoteReceivedBtn: 'माल मिळाला',
    enableReminderNotifBtn: 'रिमाइंडर अलर्ट सुरू करा',
    reminderNotifExplainer: 'ब्राउझर अलर्ट सुरू ठेवा जेणेकरून गल्ला गुरु ठरलेल्या दिवशी सकाळी ९ वाजता आणि डिलिव्हरीच्या आदल्या दिवशी आठवण करून देईल.',
    connectedShopsTitle: 'जोडलेली दुकाने',
    shopTypes: {
      kirana: 'किराणा / जनरल स्टोअर',
      clothing: 'कापड / साडी दुकान',
      medical: 'मेडिकल / फार्मसी',
      electronics: 'इलेक्ट्रॉनिक्स / मोबाईल',
      other: 'इतर दुकान',
    },
    samplePrompts: [
      'आसपासच्या हॉस्टेल आणि ऑफिसनुसार कोणत्या नवीन वस्तू ठेवाव्यात?',
      'गुप्तांचा गहू उशिरा आहे — पर्यायी पुरवठादाराकडे ऑर्डर बनवा',
      'संध्याकाळच्या गर्दीत कमी विक्री होणारा माल कसा खपवावा?',
      'थकीत उधारी ग्राहकांना UPI पेमेंट रिमाइंडर पाठवा',
    ],
  },
};
