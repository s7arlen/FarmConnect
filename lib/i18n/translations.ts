export type Language = "en" | "kn" | "hi";

export interface Translations {
  // Navigation & Branding
  brandTagline: string;
  localFarmMarket: string;
  directMarketplace: string;
  farmerPortal: string;
  bulkBuyerPortal: string;
  adminConsole: string;
  nearLabel: string;
  changeLabel: string;
  installLabel: string;
  home: string;
  explore: string;
  exploreProduce: string;
  farmers: string;
  nearbyFarmersNav: string;
  howItWorks: string;
  about: string;
  contact: string;
  privacy: string;
  terms: string;
  cart: string;
  myCart: string;
  orders: string;
  myOrders: string;
  profile: string;
  stock: string;
  wishlist: string;
  bulkBuying: string;
  settings: string;
  login: string;
  signIn: string;
  register: string;
  logout: string;
  dashboard: string;
  sellOnFarmConnect: string;
  overview: string;
  farmerVerification: string;
  allUsers: string;
  farmersDirectory: string;
  buyersDirectory: string;
  produceModeration: string;
  allOrders: string;
  reportsDisputes: string;
  systemSettings: string;
  myProducts: string;
  stockManagement: string;
  addProduct: string;
  bulkRequests: string;
  analytics: string;
  farmProfile: string;
  harvest: string;
  listShort: string;
  payouts: string;
  requirements: string;
  newRequirement: string;
  findFarmersMatches: string;
  bulkOrders: string;
  companyProfile: string;
  matches: string;
  verifyShort: string;
  usersShort: string;
  productsShort: string;
  buyerMenu: string;
  farmerMenu: string;
  bulkBuyerMenu: string;
  adminMenu: string;
  postLabel: string;

  // Footer
  footerPlatform: string;
  footerCompany: string;
  footerSupport: string;
  footerForFarmers: string;
  footerForBuyers: string;
  footerAboutUs: string;
  footerContactUs: string;
  footerContactSupport: string;
  footerPlatformGuide: string;
  footerCommunity: string;
  footerPrivacyPolicy: string;
  footerTermsOfService: string;
  footerDescription: string;
  footerTaglineBottom: string;
  footerRightsReserved: string;
  footerMobileTagline: string;

  // Home / Storefront
  morningHarvestBadge: string;
  heroTitle: string;
  heroSubtitlePrefix: string;
  heroSubtitleSuffix: string;
  exploreHarvest: string;
  freshProduceNearYou: string;
  seeAll: string;
  allLabel: string;
  noProduceMatchesFilter: string;
  tryClearingSearch: string;
  showAllProduce: string;
  notificationsTitle: string;
  noNotifications: string;
  markAllRead: string;

  // Search & Filters
  searchPlaceholder: string;
  searchFarmsPlaceholder: string;
  categories: string;
  browseCategories: string;
  allCategories: string;
  vegetables: string;
  fruits: string;
  grains: string;
  grainsShort: string;
  pulses: string;
  leafy: string;
  roots: string;
  dairy: string;
  dairyShort: string;
  herbs: string;
  spices: string;
  valueAdded: string;
  valueAddedShort: string;
  valueAddedSectionTitle: string;
  valueAddedSectionSubtitle: string;
  farmCraftedBadge: string;
  smallBatchLabel: string;
  batchDateLabel: string;
  honey: string;
  jaggery: string;
  ghee: string;
  pickles: string;
  noValueAddedMatches: string;
  other: string;
  sortNearest: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortNewest: string;
  clearFilters: string;
  filterByRadius: string;
  maxPriceFilter: string;
  underPrice: string;
  freshProductsCount: string;
  fullFarmDirectory: string;
  openFullFarmerMap: string;
  noProduceFound: string;
  noProduceFoundDesc: string;
  gridView: string;

  // Local Farmers & Map
  localFarmers: string;
  verifiedFarmersSubtitle: string;
  nearbyFarmers: string;
  nearbyLocalFarms: string;
  verifiedSmallholderSubtitle: string;
  allFarms: string;
  viewAll: string;
  viewProfile: string;
  visitFarm: string;
  viewFarm: string;
  listView: string;
  mapView: string;
  exploreMap: string;
  locateMe: string;
  locating: string;
  radiusKm: string;
  farmsFound: string;
  verifiedBadge: string;
  verifiedShort: string;
  farmingPractices: string;
  freshToday: string;
  harvestedLast24h: string;
  harvestedToday: string;
  popularCategories: string;
  exploreAll: string;
  showAllFreshToday: string;
  nearbyFarmClusters: string;

  // Buyer Dashboard & Greetings
  goodMorning: string;
  goodAfternoon: string;
  goodEvening: string;
  friend: string;
  activeOrderInProgress: string;
  activeOrderLabel: string;
  statusLabel: string;
  localFarm: string;
  away: string;
  produceItemsSingular: string;
  produceItemsPlural: string;
  bulkCalloutBadge: string;
  bulkCalloutTitle: string;
  bulkCalloutDesc: string;
  postBulkRequest: string;

  // Product, Cart & Ordering
  addToCart: string;
  addShort: string;
  addedToCart: string;
  pricePerUnit: string;
  inStock: string;
  limitedStock: string;
  outOfStock: string;
  outShort: string;
  freshProduceLabel: string;
  harvestDate: string;
  directFromFarm: string;
  checkout: string;
  orderTotal: string;
  pickup: string;
  localDelivery: string;
  placeOrder: string;
  cartEmptyTitle: string;
  cartEmptyDesc: string;
  freeDeliveryUnlocked: string;
  freeDeliveryThresholdPrefix: string;
  addMorePrefix: string;
  unlockFreeDeliverySuffix: string;
  billSummary: string;
  itemTotal: string;
  expressDawnDelivery: string;
  freeLabel: string;
  toPay: string;
  proceedToCheckout: string;

  // Profile & Settings
  editProfile: string;
  savedLabel: string;
  localFarmsLabel: string;
  accountPreferences: string;
  savedDeliveryAddress: string;
  primaryLabel: string;
  languageLabel: string;
  notificationsLabel: string;
  pushSmsEnabled: string;
  orderAlertsPaused: string;
  helpSupport: string;
  faqCustomerCare: string;
  notSignedIn: string;
  accountMember: string;
  verifiedBuyer: string;
  verifiedBulkBuyer: string;
  verifiedFarmer: string;

  // Orders & Wishlist
  allTab: string;
  activeTab: string;
  completedTab: string;
  cancelledTab: string;
  noOrdersYet: string;
  ordersAppearHere: string;
  myWishlist: string;
  savedForLater: string;
  clearAll: string;
  nothingSavedYet: string;
  saveFavouriteProduce: string;
  browseProduce: string;
  clearWishlistTitle: string;
  cancelLabel: string;
  itemLabel: string;
  itemsLabel: string;

  // Farmer Dashboard
  farmUpdates: string;
  morningHarvestWindowOpen: string;
  pendingPickups: string;
  weeklyEarnings: string;
  thisWeekGrowth: string;
  activeLabel: string;
  harvestsLabel: string;
  ratingLabel: string;
  directEarningsValue: string;
  earningsLabel: string;
  addNewHarvest: string;
  activeHarvestListings: string;
  manageAll: string;
  noHarvestsListedYet: string;
  publishTodaysHarvest: string;
  addHarvest: string;
  leftLabel: string;
  pickedMorning: string;

  // Order Statuses
  statusRequested: string;
  statusAccepted: string;
  statusPreparing: string;
  statusReady: string;
  statusCompleted: string;
  statusRejected: string;
  statusCancelled: string;

  // Roles
  roleFarmer: string;
  roleBuyer: string;
  roleBulkBuyer: string;
  roleAdmin: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandTagline: "Know your farmer. Know your food.",
    localFarmMarket: "Local Farm Market",
    directMarketplace: "Direct Marketplace",
    farmerPortal: "Farmer Portal",
    bulkBuyerPortal: "Bulk Buyer Portal",
    adminConsole: "Admin Console",
    nearLabel: "Near:",
    changeLabel: "Change",
    installLabel: "Install",
    home: "Home",
    explore: "Explore",
    exploreProduce: "Explore Produce",
    farmers: "Farmers",
    nearbyFarmersNav: "Nearby Farmers",
    howItWorks: "How It Works",
    about: "About",
    contact: "Contact",
    privacy: "Privacy",
    terms: "Terms",
    cart: "Cart",
    myCart: "My Cart",
    orders: "Orders",
    myOrders: "My Orders",
    profile: "Profile",
    stock: "Stock",
    wishlist: "Wishlist",
    bulkBuying: "Bulk Buying",
    settings: "Settings",
    login: "Log in",
    signIn: "Sign In",
    register: "Register",
    logout: "Log out",
    dashboard: "Dashboard",
    sellOnFarmConnect: "Sell on FarmConnect",
    overview: "Overview",
    farmerVerification: "Farmer Verification",
    allUsers: "All Users",
    farmersDirectory: "Farmers Directory",
    buyersDirectory: "Buyers Directory",
    produceModeration: "Produce Moderation",
    allOrders: "All Orders",
    reportsDisputes: "Reports & Disputes",
    systemSettings: "System Settings",
    myProducts: "My Products",
    stockManagement: "Stock Management",
    addProduct: "Add Product",
    bulkRequests: "Bulk Requests",
    analytics: "Analytics",
    farmProfile: "Farm Profile",
    harvest: "Harvest",
    listShort: "+ List",
    payouts: "Payouts",
    requirements: "Requirements",
    newRequirement: "New Requirement",
    findFarmersMatches: "Find Farmers & Matches",
    bulkOrders: "Bulk Orders",
    companyProfile: "Company Profile",
    matches: "Matches",
    verifyShort: "Verify",
    usersShort: "Users",
    productsShort: "Products",
    buyerMenu: "Buyer Menu",
    farmerMenu: "Farmer Menu",
    bulkBuyerMenu: "Bulk Buyer Menu",
    adminMenu: "Admin Menu",
    postLabel: "Post",

    footerPlatform: "Platform",
    footerCompany: "Company",
    footerSupport: "Support",
    footerForFarmers: "For Farmers",
    footerForBuyers: "For Buyers",
    footerAboutUs: "About Us",
    footerContactUs: "Contact Us",
    footerContactSupport: "Contact Support",
    footerPlatformGuide: "Platform Guide",
    footerCommunity: "Community",
    footerPrivacyPolicy: "Privacy Policy",
    footerTermsOfService: "Terms of Service",
    footerDescription:
      "Connecting local family farms directly with consumers and businesses across Karnataka. Zero middlemen markup.",
    footerTaglineBottom: "Supporting verified local farmers across Karnataka",
    footerRightsReserved: "All rights reserved.",
    footerMobileTagline: "Direct from local farms",

    morningHarvestBadge: "MORNING HARVEST • PICKED AT DAWN",
    heroTitle: "Fresh Produce Direct from Local Farms",
    heroSubtitlePrefix: "Hand-picked at daybreak by local growers near",
    heroSubtitleSuffix: "delivered to your doorstep within hours. 100% direct, zero commission.",
    exploreHarvest: "Explore Harvest",
    freshProduceNearYou: "Fresh Produce Near You",
    seeAll: "See All",
    allLabel: "All",
    noProduceMatchesFilter: "No produce matches your current filter.",
    tryClearingSearch: "Try clearing your search or viewing all produce categories.",
    showAllProduce: "Show All Produce",
    notificationsTitle: "Notifications",
    noNotifications: "You're all caught up! No notifications yet.",
    markAllRead: "Mark all as read",

    searchPlaceholder: "Search fresh vegetables, fruits, grains...",
    searchFarmsPlaceholder: "Search farms or farmers by name or place...",
    categories: "Categories",
    browseCategories: "Browse Categories",
    allCategories: "All Categories",
    vegetables: "Vegetables",
    fruits: "Fruits",
    grains: "Grains & Pulses",
    grainsShort: "Grains",
    pulses: "Pulses",
    leafy: "Leafy Greens",
    roots: "Roots & Tubers",
    dairy: "Dairy & Eggs",
    dairyShort: "Dairy",
    herbs: "Herbs & Spices",
    spices: "Spices",
    valueAdded: "Value-Added Products",
    valueAddedShort: "Value-Added",
    valueAddedSectionTitle: "Value-Added Products",
    valueAddedSectionSubtitle:
      "Small-batch honey, jaggery, A2 ghee & homemade pickles crafted on local farms",
    farmCraftedBadge: "Farm-Crafted",
    smallBatchLabel: "Small-Batch",
    batchDateLabel: "Batch / Packed",
    honey: "Honey",
    jaggery: "Jaggery",
    ghee: "Ghee",
    pickles: "Pickles",
    noValueAddedMatches: "No value-added products match this filter.",
    other: "Other Produce",
    sortNearest: "Nearest",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortNewest: "Recently Harvested",
    clearFilters: "Clear Filters",
    filterByRadius: "Distance Radius",
    maxPriceFilter: "Max Price Filter",
    underPrice: "Under",
    freshProductsCount: "fresh products",
    fullFarmDirectory: "Full Farm Directory",
    openFullFarmerMap: "Open Full Farmer Map",
    noProduceFound: "No produce found",
    noProduceFoundDesc: "Try clearing your filters or searching for another crop.",
    gridView: "Grid View",

    localFarmers: "Local Farmers",
    verifiedFarmersSubtitle: "Verified local farmers growing with care in your community",
    nearbyFarmers: "Nearby Farmers",
    nearbyLocalFarms: "Nearby Local Farms",
    verifiedSmallholderSubtitle: "Verified smallholder farmers in your region",
    allFarms: "All Farms",
    viewAll: "View All",
    viewProfile: "View Profile",
    visitFarm: "Visit Farm",
    viewFarm: "View Farm",
    listView: "List View",
    mapView: "Map View",
    exploreMap: "Explore Map",
    locateMe: "My Location",
    locating: "Locating...",
    radiusKm: "Radius",
    farmsFound: "farmers located in your area",
    verifiedBadge: "Verified Farm",
    verifiedShort: "Verified",
    farmingPractices: "Farming Practices",
    freshToday: "Fresh Today",
    harvestedLast24h: "Harvested within the last 24 hours",
    harvestedToday: "Harvested Today",
    popularCategories: "Popular Categories",
    exploreAll: "Explore All",
    showAllFreshToday: "Show All Fresh Today",
    nearbyFarmClusters: "Nearby Farm Clusters",

    goodMorning: "Good morning",
    goodAfternoon: "Good afternoon",
    goodEvening: "Good evening",
    friend: "Friend",
    activeOrderInProgress: "Active Order in Progress",
    activeOrderLabel: "Active Order",
    statusLabel: "Status",
    localFarm: "Local Farm",
    away: "away",
    produceItemsSingular: "produce item",
    produceItemsPlural: "produce items",
    bulkCalloutBadge: "Commercial Bulk Procurement",
    bulkCalloutTitle: "Buying for a Restaurant, Hostel or Supermarket?",
    bulkCalloutDesc:
      "Post requirements in bulk (100 kg+) and get matched directly with verified farmers at farm-gate pricing.",
    postBulkRequest: "Post Bulk Request",

    addToCart: "Add to Cart",
    addShort: "Add",
    addedToCart: "Added",
    pricePerUnit: "per",
    inStock: "In Stock",
    limitedStock: "Limited Stock",
    outOfStock: "Sold Out",
    outShort: "Out",
    freshProduceLabel: "Fresh Produce",
    harvestDate: "Harvested",
    directFromFarm: "Direct from farm",
    checkout: "Checkout",
    orderTotal: "Total Amount",
    pickup: "Direct Farm Pickup",
    localDelivery: "Local Delivery",
    placeOrder: "Place Order",
    cartEmptyTitle: "Your cart is empty",
    cartEmptyDesc: "Add fresh morning harvests from local farms near",
    freeDeliveryUnlocked: "Express Dawn Delivery Unlocked",
    freeDeliveryThresholdPrefix: "Free on orders above",
    addMorePrefix: "Add",
    unlockFreeDeliverySuffix: "more to unlock Free Express Dawn Delivery",
    billSummary: "Bill Summary",
    itemTotal: "Item Total",
    expressDawnDelivery: "Express Dawn Delivery",
    freeLabel: "FREE",
    toPay: "To Pay",
    proceedToCheckout: "Proceed to Checkout",

    editProfile: "Edit Profile",
    savedLabel: "Saved",
    localFarmsLabel: "Local Farms",
    accountPreferences: "Account & Preferences",
    savedDeliveryAddress: "Saved Delivery Address",
    primaryLabel: "Primary",
    languageLabel: "Language",
    notificationsLabel: "Notifications",
    pushSmsEnabled: "Push & SMS enabled",
    orderAlertsPaused: "Order alerts paused",
    helpSupport: "Help & Support",
    faqCustomerCare: "FAQ & customer care",
    notSignedIn: "Not signed in",
    accountMember: "Account Member",
    verifiedBuyer: "Verified Buyer",
    verifiedBulkBuyer: "Verified Bulk Buyer",
    verifiedFarmer: "Verified Farmer",

    allTab: "All",
    activeTab: "Active",
    completedTab: "Completed",
    cancelledTab: "Cancelled",
    noOrdersYet: "No orders yet",
    ordersAppearHere: "Your orders will appear here once you place them.",
    myWishlist: "My Wishlist",
    savedForLater: "saved for later",
    clearAll: "Clear All",
    nothingSavedYet: "Nothing saved yet",
    saveFavouriteProduce: "Save your favourite farm produce to quickly find and order them.",
    browseProduce: "Browse Produce",
    clearWishlistTitle: "Clear Wishlist?",
    cancelLabel: "Cancel",
    itemLabel: "item",
    itemsLabel: "items",

    farmUpdates: "Farm Updates",
    morningHarvestWindowOpen: "Morning Harvest Window Open",
    pendingPickups: "Pending Pickups",
    weeklyEarnings: "Weekly Earnings",
    thisWeekGrowth: "+18% this week",
    activeLabel: "Active",
    harvestsLabel: "Harvests",
    ratingLabel: "Rating",
    directEarningsValue: "100% Direct",
    earningsLabel: "Earnings",
    addNewHarvest: "Add New Harvest",
    activeHarvestListings: "Active Harvest Listings",
    manageAll: "Manage All",
    noHarvestsListedYet: "No harvests listed yet",
    publishTodaysHarvest: "Publish today's morning harvest so nearby buyers can order directly.",
    addHarvest: "Add Harvest",
    leftLabel: "left",
    pickedMorning: "Picked 6:00 AM",

    statusRequested: "Awaiting Approval",
    statusAccepted: "Order Confirmed",
    statusPreparing: "Preparing Harvest",
    statusReady: "Ready / Out for Delivery",
    statusCompleted: "Delivered",
    statusRejected: "Declined",
    statusCancelled: "Cancelled",

    roleFarmer: "Farmer",
    roleBuyer: "Retail Consumer",
    roleBulkBuyer: "Bulk Procurer",
    roleAdmin: "Administrator",
  },

  kn: {
    brandTagline: "ನಿಮ್ಮ ರೈತರನ್ನು ತಿಳಿಯಿರಿ. ನಿಮ್ಮ ಆಹಾರವನ್ನು ತಿಳಿಯಿರಿ.",
    localFarmMarket: "ಸ್ಥಳೀಯ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ",
    directMarketplace: "ನೇರ ಮಾರುಕಟ್ಟೆ",
    farmerPortal: "ರೈತ ಪೋರ್ಟಲ್",
    bulkBuyerPortal: "ಸಗಟು ಖರೀದಿದಾರ ಪೋರ್ಟಲ್",
    adminConsole: "ನಿರ್ವಾಹಕ ಕನ್ಸೋಲ್",
    nearLabel: "ಹತ್ತಿರ:",
    changeLabel: "ಬದಲಿಸಿ",
    installLabel: "ಇನ್‌ಸ್ಟಾಲ್",
    home: "ಮುಖಪುಟ",
    explore: "ಅನ್ವೇಷಿಸಿ",
    exploreProduce: "ಉತ್ಪನ್ನಗಳನ್ನು ಅನ್ವೇಷಿಸಿ",
    farmers: "ರೈತರು",
    nearbyFarmersNav: "ಹತ್ತಿರದ ರೈತರು",
    howItWorks: "ಇದು ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ",
    about: "ನಮ್ಮ ಬಗ್ಗೆ",
    contact: "ಸಂಪರ್ಕಿಸಿ",
    privacy: "ಗೌಪ್ಯತೆ",
    terms: "ನಿಯಮಗಳು",
    cart: "ಕಾರ್ಟ್",
    myCart: "ನನ್ನ ಕಾರ್ಟ್",
    orders: "ಆದೇಶಗಳು",
    myOrders: "ನನ್ನ ಆದೇಶಗಳು",
    profile: "ಪ್ರೊಫೈಲ್",
    stock: "ದಾಸ್ತಾನು",
    wishlist: "ಇಷ್ಟಪಟ್ಟಿ",
    bulkBuying: "ಸಗಟು ಖರೀದಿ",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    login: "ಲಾಗಿನ್",
    signIn: "ಸೈನ್ ಇನ್",
    register: "ನೋಂದಣಿ",
    logout: "ಲಾಗ್ ಔಟ್",
    dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    sellOnFarmConnect: "ಫಾರ್ಮ್‌ಕನೆಕ್ಟ್‌ನಲ್ಲಿ ಮಾರಾಟ ಮಾಡಿ",
    overview: "ಅವಲೋಕನ",
    farmerVerification: "ರೈತರ ಪರಿಶೀಲನೆ",
    allUsers: "ಎಲ್ಲಾ ಬಳಕೆದಾರರು",
    farmersDirectory: "ರೈತರ ಪಟ್ಟಿ",
    buyersDirectory: "ಖರೀದಿದಾರರ ಪಟ್ಟಿ",
    produceModeration: "ಉತ್ಪನ್ನ ಪರಿಶೀಲನೆ",
    allOrders: "ಎಲ್ಲಾ ಆದೇಶಗಳು",
    reportsDisputes: "ವರದಿಗಳು ಮತ್ತು ವಿವಾದಗಳು",
    systemSettings: "ಸಿಸ್ಟಮ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    myProducts: "ನನ್ನ ಉತ್ಪನ್ನಗಳು",
    stockManagement: "ದಾಸ್ತಾನು ನಿರ್ವಹಣೆ",
    addProduct: "ಉತ್ಪನ್ನ ಸೇರಿಸಿ",
    bulkRequests: "ಸಗಟು ವಿನಂತಿಗಳು",
    analytics: "ವಿಶ್ಲೇಷಣೆ",
    farmProfile: "ಫಾರ್ಮ್ ಪ್ರೊಫೈಲ್",
    harvest: "ಫಸಲು",
    listShort: "+ ಸೇರಿಸಿ",
    payouts: "ಪಾವತಿಗಳು",
    requirements: "ಅವಶ್ಯಕತೆಗಳು",
    newRequirement: "ಹೊಸ ವಿನಂತಿ",
    findFarmersMatches: "ರೈತರನ್ನು ಹುಡುಕಿ",
    bulkOrders: "ಸಗಟು ಆದೇಶಗಳು",
    companyProfile: "ಕಂಪನಿ ಪ್ರೊಫೈಲ್",
    matches: "ಹೊಂದಾಣಿಕೆಗಳು",
    verifyShort: "ಪರಿಶೀಲಿಸಿ",
    usersShort: "ಬಳಕೆದಾರರು",
    productsShort: "ಉತ್ಪನ್ನಗಳು",
    buyerMenu: "ಖರೀದಿದಾರ ಮೆನು",
    farmerMenu: "ರೈತ ಮೆನು",
    bulkBuyerMenu: "ಸಗಟು ಖರೀದಿದಾರ ಮೆನು",
    adminMenu: "ನಿರ್ವಾಹಕ ಮೆನು",
    postLabel: "ಪೋಸ್ಟ್",

    footerPlatform: "ವೇದಿಕೆ",
    footerCompany: "ಕಂಪನಿ",
    footerSupport: "ಬೆಂಬಲ",
    footerForFarmers: "ರೈತರಿಗಾಗಿ",
    footerForBuyers: "ಖರೀದಿದಾರರಿಗಾಗಿ",
    footerAboutUs: "ನಮ್ಮ ಬಗ್ಗೆ",
    footerContactUs: "ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ",
    footerContactSupport: "ಬೆಂಬಲವನ್ನು ಸಂಪರ್ಕಿಸಿ",
    footerPlatformGuide: "ವೇದಿಕೆ ಮಾರ್ಗದರ್ಶಿ",
    footerCommunity: "ಸಮುದಾಯ",
    footerPrivacyPolicy: "ಗೌಪ್ಯತಾ ನೀತಿ",
    footerTermsOfService: "ಸೇವಾ ನಿಯಮಗಳು",
    footerDescription:
      "ಕರ್ನಾಟಕದಾದ್ಯಂತ ಸ್ಥಳೀಯ ರೈತ ಕುಟುಂಬಗಳನ್ನು ಗ್ರಾಹಕರು ಮತ್ತು ವ್ಯಾಪಾರಗಳೊಂದಿಗೆ ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸುವ ವೇದಿಕೆ.",
    footerTaglineBottom: "ಕರ್ನಾಟಕದಾದ್ಯಂತ ದೃಢೀಕೃತ ಸ್ಥಳೀಯ ರೈತರಿಗೆ ಬೆಂಬಲ",
    footerRightsReserved: "ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.",
    footerMobileTagline: "ಸ್ಥಳೀಯ ಹೊಲಗಳಿಂದ ನೇರವಾಗಿ",

    morningHarvestBadge: "ಬೆಳಗಿನ ಫಸಲು • ಮುಂಜಾನೆ ಕೊಯ್ಲು",
    heroTitle: "ಸ್ಥಳೀಯ ಹೊಲಗಳಿಂದ ನೇರವಾಗಿ ತಾಜಾ ಉತ್ಪನ್ನಗಳು",
    heroSubtitlePrefix: "ಹತ್ತಿರದ ಸ್ಥಳೀಯ ರೈತರಿಂದ ಮುಂಜಾನೆ ಕೊಯ್ಲು ಮಾಡಿದ ತಾಜಾ ಉತ್ಪನ್ನಗಳು —",
    heroSubtitleSuffix: "ಗಂಟೆಗಳಲ್ಲಿ ನಿಮ್ಮ ಮನೆ ಬಾಗಿಲಿಗೆ. 100% ನೇರ, ಶೂನ್ಯ ಕಮಿಷನ್.",
    exploreHarvest: "ಫಸಲನ್ನು ಅನ್ವೇಷಿಸಿ",
    freshProduceNearYou: "ನಿಮ್ಮ ಹತ್ತಿರದ ತಾಜಾ ಉತ್ಪನ್ನಗಳು",
    seeAll: "ಎಲ್ಲವನ್ನೂ ನೋಡಿ",
    allLabel: "ಎಲ್ಲಾ",
    noProduceMatchesFilter: "ನಿಮ್ಮ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದಿಕೆಯಾಗುವ ಉತ್ಪನ್ನಗಳು ಕಂಡುಬಂದಿಲ್ಲ.",
    tryClearingSearch: "ಹುಡುಕಾಟವನ್ನು ತೆರವುಗೊಳಿಸಿ ಅಥವಾ ಎಲ್ಲಾ ವರ್ಗಗಳನ್ನು ನೋಡಿ.",
    showAllProduce: "ಎಲ್ಲಾ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ",
    notificationsTitle: "ಸೂಚನೆಗಳು",
    noNotifications: "ಯಾವುದೇ ಹೊಸ ಸೂಚನೆಗಳಿಲ್ಲ.",
    markAllRead: "ಎಲ್ಲವನ್ನೂ ಓದಿದ್ದಾಗಿ ಗುರುತಿಸಿ",

    searchPlaceholder: "ತಾಜಾ ತರಕಾರಿಗಳು, ಹಣ್ಣುಗಳು, ಧಾನ್ಯಗಳನ್ನು ಹುಡುಕಿ...",
    searchFarmsPlaceholder: "ರೈತರು ಅಥವಾ ಫಾರ್ಮ್ ಹೆಸರನ್ನು ಹುಡುಕಿ...",
    categories: "ವರ್ಗಗಳು",
    browseCategories: "ವರ್ಗಗಳನ್ನು ನೋಡಿ",
    allCategories: "ಎಲ್ಲಾ ವರ್ಗಗಳು",
    vegetables: "ತರಕಾರಿಗಳು",
    fruits: "ಹಣ್ಣುಗಳು",
    grains: "ಧಾನ್ಯಗಳು ಮತ್ತು ಕಾಳುಗಳು",
    grainsShort: "ಧಾನ್ಯಗಳು",
    pulses: "ಕಾಳುಗಳು",
    leafy: "ಸೊಪ್ಪುಗಳು",
    roots: "ಬೇರು ಮತ್ತು ಗೆಡ್ಡೆಗಳು",
    dairy: "ಡೈರಿ ಮತ್ತು ಮೊಟ್ಟೆಗಳು",
    dairyShort: "ಡೈರಿ",
    herbs: "ಮೂಲಿಕೆಗಳು ಮತ್ತು ಮಸಾಲೆಗಳು",
    spices: "ಮಸಾಲೆಗಳು",
    valueAdded: "ಮೌಲ್ಯವರ್ಧಿತ ಉತ್ಪನ್ನಗಳು",
    valueAddedShort: "ಮೌಲ್ಯವರ್ಧಿತ",
    valueAddedSectionTitle: "ಮೌಲ್ಯವರ್ಧಿತ ಕೃಷಿ ಉತ್ಪನ್ನಗಳು",
    valueAddedSectionSubtitle:
      "ಸ್ಥಳೀಯ ಫಾರ್ಮ್‌ಗಳಲ್ಲಿ ತಯಾರಿಸಿದ ಶುದ್ಧ ಜೇನುತುಪ್ಪ, ಬೆಲ್ಲ, ತುಪ್ಪ ಮತ್ತು ಉಪ್ಪಿನಕಾಯಿ",
    farmCraftedBadge: "ಫಾರ್ಮ್ ತಯಾರಿಕೆ",
    smallBatchLabel: "ಸಣ್ಣ ಬ್ಯಾಚ್",
    batchDateLabel: "ತಯಾರಿಸಿದ ದಿನಾಂಕ",
    honey: "ಜೇನುತುಪ್ಪ",
    jaggery: "ಬೆಲ್ಲ",
    ghee: "ತುಪ್ಪ",
    pickles: "ಉಪ್ಪಿನಕಾಯಿ",
    noValueAddedMatches: "ಈ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ಮೌಲ್ಯವರ್ಧಿತ ಉತ್ಪನ್ನಗಳಿಲ್ಲ.",
    other: "ಇತರೆ ಉತ್ಪನ್ನಗಳು",
    sortNearest: "ಅತ್ಯಂತ ಹತ್ತಿರ",
    sortPriceAsc: "ಕಡಿಮೆ ಬೆಲೆ ಮೊದಲು",
    sortPriceDesc: "ಹೆಚ್ಚು ಬೆಲೆ ಮೊದಲು",
    sortNewest: "ಇತ್ತೀಚಿನ ಫಸಲು",
    clearFilters: "ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ",
    filterByRadius: "ದೂರದ ವ್ಯಾಪ್ತಿ",
    maxPriceFilter: "ಗರಿಷ್ಠ ಬೆಲೆ ಫಿಲ್ಟರ್",
    underPrice: "ಕಡಿಮೆ ₹",
    freshProductsCount: "ತಾಜಾ ಉತ್ಪನ್ನಗಳು",
    fullFarmDirectory: "ಸಂಪೂರ್ಣ ಫಾರ್ಮ್ ಪಟ್ಟಿ",
    openFullFarmerMap: "ಸಂಪೂರ್ಣ ರೈತರ ನಕ್ಷೆ ತೆರೆಯಿರಿ",
    noProduceFound: "ಉತ್ಪನ್ನಗಳು ಕಂಡುಬಂದಿಲ್ಲ",
    noProduceFoundDesc: "ಫಿಲ್ಟರ್‌ಗಳನ್ನು ತೆರವುಗೊಳಿಸಿ ಅಥವಾ ಬೇರೆ ಬೆಳೆಯನ್ನು ಹುಡುಕಿ.",
    gridView: "ಗ್ರಿಡ್ ನೋಟ",

    localFarmers: "ಸ್ಥಳೀಯ ರೈತರು",
    verifiedFarmersSubtitle: "ನಿಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ ನೈಸರ್ಗಿಕವಾಗಿ ಬೆಳೆಯುವ ದೃಢೀಕೃತ ರೈತರು",
    nearbyFarmers: "ಹತ್ತಿರದ ರೈತರು",
    nearbyLocalFarms: "ಹತ್ತಿರದ ಸ್ಥಳೀಯ ಫಾರ್ಮ್‌ಗಳು",
    verifiedSmallholderSubtitle: "ನಿಮ್ಮ ಪ್ರದೇಶದ ದೃಢೀಕೃತ ರೈತರು",
    allFarms: "ಎಲ್ಲಾ ಫಾರ್ಮ್‌ಗಳು",
    viewAll: "ಎಲ್ಲವನ್ನೂ ವೀಕ್ಷಿಸಿ",
    viewProfile: "ಪ್ರೊಫೈಲ್ ವೀಕ್ಷಿಸಿ",
    visitFarm: "ಫಾರ್ಮ್ ವೀಕ್ಷಿಸಿ",
    viewFarm: "ಫಾರ್ಮ್ ನೋಡಿ",
    listView: "ಪಟ್ಟಿ ನೋಟ",
    mapView: "ನಕ್ಷೆ ನೋಟ",
    exploreMap: "ನಕ್ಷೆ ನೋಡಿ",
    locateMe: "ನನ್ನ ಸ್ಥಳ",
    locating: "ಸ್ಥಳ ಹುಡುಕಲಾಗುತ್ತಿದೆ...",
    radiusKm: "ವ್ಯಾಪ್ತಿ",
    farmsFound: "ಸ್ಥಳೀಯ ರೈತರು ಲಭ್ಯವಿದ್ದಾರೆ",
    verifiedBadge: "ದೃಢೀಕೃತ ಫಾರ್ಮ್",
    verifiedShort: "ದೃಢೀಕೃತ",
    farmingPractices: "ಕೃಷಿ ವಿಧಾನಗಳು",
    freshToday: "ಇಂದಿನ ತಾಜಾ ಫಸಲು",
    harvestedLast24h: "ಕಳೆದ 24 ಗಂಟೆಗಳಲ್ಲಿ ಕೊಯ್ಲು ಮಾಡಲಾಗಿದೆ",
    harvestedToday: "ಇಂದು ಕೊಯ್ಲು ಮಾಡಿದ್ದು",
    popularCategories: "ಜನಪ್ರಿಯ ವರ್ಗಗಳು",
    exploreAll: "ಎಲ್ಲವನ್ನೂ ಅನ್ವೇಷಿಸಿ",
    showAllFreshToday: "ಇಂದಿನ ಎಲ್ಲಾ ತಾಜಾ ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ",
    nearbyFarmClusters: "ಹತ್ತಿರದ ಕೃಷಿ ಪ್ರದೇಶಗಳು",

    goodMorning: "ಶುಭೋದಯ",
    goodAfternoon: "ಶುಭ ಮಧ್ಯಾಹ್ನ",
    goodEvening: "ಶುಭ ಸಂಜೆ",
    friend: "ಸ್ನೇಹಿತ",
    activeOrderInProgress: "ಪ್ರಗತಿಯಲ್ಲಿರುವ ಸಕ್ರಿಯ ಆದೇಶ",
    activeOrderLabel: "ಸಕ್ರಿಯ ಆದೇಶ",
    statusLabel: "ಸ್ಥಿತಿ",
    localFarm: "ಸ್ಥಳೀಯ ಫಾರ್ಮ್",
    away: "ದೂರ",
    produceItemsSingular: "ಉತ್ಪನ್ನ",
    produceItemsPlural: "ಉತ್ಪನ್ನಗಳು",
    bulkCalloutBadge: "ವಾಣಿಜ್ಯ ಸಗಟು ಖರೀದಿ",
    bulkCalloutTitle: "ಹೋಟೆಲ್, ಹಾಸ್ಟೆಲ್ ಅಥವಾ ಸೂಪರ್‌ಮಾರ್ಕೆಟ್‌ಗೆ ಖರೀದಿಸುತ್ತಿದ್ದೀರಾ?",
    bulkCalloutDesc:
      "ಸಗಟು ಅವಶ್ಯಕತೆಗಳನ್ನು (100 kg+) ಪೋಸ್ಟ್ ಮಾಡಿ ಮತ್ತು ನೇರವಾಗಿ ದೃಢೀಕೃತ ರೈತರೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಿ.",
    postBulkRequest: "ಸಗಟು ವಿನಂತಿ ಪೋಸ್ಟ್ ಮಾಡಿ",

    addToCart: "ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ",
    addShort: "ಸೇರಿಸಿ",
    addedToCart: "ಸೇರಿಸಲಾಗಿದೆ",
    pricePerUnit: "ಪ್ರತಿ",
    inStock: "ದಾಸ್ತಾನು ಇದೆ",
    limitedStock: "ಸೀಮಿತ ದಾಸ್ತಾನು",
    outOfStock: "ಮುಗಿದಿದೆ",
    outShort: "ಖಾಲಿ",
    freshProduceLabel: "ತಾಜಾ ಉತ್ಪನ್ನ",
    harvestDate: "ಕೊಯ್ಲು ದಿನಾಂಕ",
    directFromFarm: "ನೇರವಾಗಿ ಹೊಲದಿಂದ",
    checkout: "ಚೆಕ್‌ಔಟ್",
    orderTotal: "ಒಟ್ಟು ಮೊತ್ತ",
    pickup: "ನೇರ ಹೊಲದ ಪಿಕಪ್",
    localDelivery: "ಸ್ಥಳೀಯ ವಿತರಣೆ",
    placeOrder: "ಆದೇಶ ನೀಡಿ",
    cartEmptyTitle: "ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ",
    cartEmptyDesc: "ಹತ್ತಿರದ ಸ್ಥಳೀಯ ಫಾರ್ಮ್‌ಗಳಿಂದ ತಾಜಾ ಬೆಳಗಿನ ಫಸಲನ್ನು ಸೇರಿಸಿ:",
    freeDeliveryUnlocked: "ಉಚಿತ ಬೆಳಗಿನ ವಿತರಣೆ ಲಭ್ಯವಿದೆ",
    freeDeliveryThresholdPrefix: "ಮೇಲಿನ ಆದೇಶಗಳಿಗೆ ಉಚಿತ:",
    addMorePrefix: "ಇನ್ನೂ",
    unlockFreeDeliverySuffix: "ಸೇರಿಸಿ ಉಚಿತ ಬೆಳಗಿನ ವಿತರಣೆ ಪಡೆಯಿರಿ",
    billSummary: "ಬಿಲ್ ವಿವರ",
    itemTotal: "ಉತ್ಪನ್ನಗಳ ಒಟ್ಟು",
    expressDawnDelivery: "ಬೆಳಗಿನ ಎಕ್ಸ್‌ಪ್ರೆಸ್ ವಿತರಣೆ",
    freeLabel: "ಉಚಿತ",
    toPay: "ಪಾವತಿಸಬೇಕಾದ ಮೊತ್ತ",
    proceedToCheckout: "ಚೆಕ್‌ಔಟ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ",

    editProfile: "ಪ್ರೊಫೈಲ್ ತಿದ್ದುಪಡಿ",
    savedLabel: "ಉಳಿತಾಯ",
    localFarmsLabel: "ಸ್ಥಳೀಯ ಫಾರ್ಮ್‌ಗಳು",
    accountPreferences: "ಖಾತೆ ಮತ್ತು ಆದ್ಯತೆಗಳು",
    savedDeliveryAddress: "ಉಳಿಸಿದ ವಿತರಣಾ ವಿಳಾಸ",
    primaryLabel: "ಪ್ರಾಥಮಿಕ",
    languageLabel: "ಭಾಷೆ",
    notificationsLabel: "ಸೂಚನೆಗಳು",
    pushSmsEnabled: "ಪುಶ್ ಮತ್ತು SMS ಸಕ್ರಿಯವಾಗಿದೆ",
    orderAlertsPaused: "ಆದೇಶ ಎಚ್ಚರಿಕೆಗಳು ವಿರಾಮಗೊಂಡಿವೆ",
    helpSupport: "ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ",
    faqCustomerCare: "ಪ್ರಶ್ನೋತ್ತರ ಮತ್ತು ಗ್ರಾಹಕ ಸೇವೆ",
    notSignedIn: "ಸೈನ್ ಇನ್ ಆಗಿಲ್ಲ",
    accountMember: "ಖಾತೆ ಸದಸ್ಯ",
    verifiedBuyer: "ದೃಢೀಕೃತ ಖರೀದಿದಾರ",
    verifiedBulkBuyer: "ದೃಢೀಕೃತ ಸಗಟು ಖರೀದಿದಾರ",
    verifiedFarmer: "ದೃಢೀಕೃತ ರೈತ",

    allTab: "ಎಲ್ಲಾ",
    activeTab: "ಸಕ್ರಿಯ",
    completedTab: "ಪೂರ್ಣಗೊಂಡ",
    cancelledTab: "ರದ್ದಾದ",
    noOrdersYet: "ಇನ್ನೂ ಯಾವುದೇ ಆದೇಶಗಳಿಲ್ಲ",
    ordersAppearHere: "ನೀವು ಆದೇಶ ನೀಡಿದ ನಂತರ ನಿಮ್ಮ ಆದೇಶಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    myWishlist: "ನನ್ನ ಇಷ್ಟಪಟ್ಟಿ",
    savedForLater: "ನಂತರಕ್ಕಾಗಿ ಉಳಿಸಲಾಗಿದೆ",
    clearAll: "ಎಲ್ಲವನ್ನೂ ತೆರವುಗೊಳಿಸಿ",
    nothingSavedYet: "ಏನೂ ಉಳಿಸಿಲ್ಲ",
    saveFavouriteProduce: "ಬೇಗನೆ ಹುಡುಕಲು ನಿಮ್ಮ ನೆಚ್ಚಿನ ಉತ್ಪನ್ನಗಳನ್ನು ಉಳಿಸಿ.",
    browseProduce: "ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ",
    clearWishlistTitle: "ಇಷ್ಟಪಟ್ಟಿ ತೆರವುಗೊಳಿಸುವುದೇ?",
    cancelLabel: "ರದ್ದುಮಾಡಿ",
    itemLabel: "ಉತ್ಪನ್ನ",
    itemsLabel: "ಉತ್ಪನ್ನಗಳು",

    farmUpdates: "ಫಾರ್ಮ್ ನವೀಕರಣಗಳು",
    morningHarvestWindowOpen: "ಬೆಳಗಿನ ಫಸಲು ಸಮಯ ತೆರೆದಿದೆ",
    pendingPickups: "ಬಾಕಿ ಪಿಕಪ್‌ಗಳು",
    weeklyEarnings: "ವಾರದ ಗಳಿಕೆ",
    thisWeekGrowth: "+18% ಈ ವಾರ",
    activeLabel: "ಸಕ್ರಿಯ",
    harvestsLabel: "ಫಸಲುಗಳು",
    ratingLabel: "ರೇಟಿಂಗ್",
    directEarningsValue: "100% ನೇರ",
    earningsLabel: "ಗಳಿಕೆ",
    addNewHarvest: "ಹೊಸ ಫಸಲು ಸೇರಿಸಿ",
    activeHarvestListings: "ಸಕ್ರಿಯ ಫಸಲು ಪಟ್ಟಿಗಳು",
    manageAll: "ಎಲ್ಲವನ್ನೂ ನಿರ್ವಹಿಸಿ",
    noHarvestsListedYet: "ಇನ್ನೂ ಯಾವುದೇ ಫಸಲು ಪಟ್ಟಿ ಮಾಡಿಲ್ಲ",
    publishTodaysHarvest: "ಹತ್ತಿರದ ಖರೀದಿದಾರರು ನೇರವಾಗಿ ಆದೇಶಿಸಲು ಇಂದಿನ ಬೆಳಗಿನ ಫಸಲನ್ನು ಪ್ರಕಟಿಸಿ.",
    addHarvest: "ಫಸಲು ಸೇರಿಸಿ",
    leftLabel: "ಉಳಿದಿದೆ",
    pickedMorning: "ಬೆಳಿಗ್ಗೆ 6:00 ಕ್ಕೆ ಕೊಯ್ಲು",

    statusRequested: "ಅನುಮೋದನೆಗೆ ಕಾಯುತ್ತಿದೆ",
    statusAccepted: "ಆರ್ಡರ್ ದೃಢೀಕರಿಸಲಾಗಿದೆ",
    statusPreparing: "ಸಿದ್ಧವಾಗುತ್ತಿದೆ",
    statusReady: "ಪಿಕಪ್ / ವಿತರಣೆಗೆ ಸಿದ್ಧ",
    statusCompleted: "ತಲುಪಿಸಲಾಗಿದೆ",
    statusRejected: "ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
    statusCancelled: "ರದ್ದುಗೊಂಡಿದೆ",

    roleFarmer: "ರೈತ",
    roleBuyer: "ಗ್ರಾಹಕ",
    roleBulkBuyer: "ಸಗಟು ಖರೀದಿದಾರ",
    roleAdmin: "ನಿರ್ವಾಹಕ",
  },

  hi: {
    brandTagline: "अपने किसान को जानें। अपने भोजन को पहचानें।",
    localFarmMarket: "स्थानीय कृषि बाज़ार",
    directMarketplace: "सीधा बाज़ार",
    farmerPortal: "किसान पोर्टल",
    bulkBuyerPortal: "थोक खरीदार पोर्टल",
    adminConsole: "प्रशासक कंसोल",
    nearLabel: "नज़दीक:",
    changeLabel: "बदलें",
    installLabel: "इंस्टॉल",
    home: "होम",
    explore: "उत्पाद खोजें",
    exploreProduce: "उत्पाद खोजें",
    farmers: "किसान",
    nearbyFarmersNav: "नज़दीकी किसान",
    howItWorks: "यह कैसे काम करता है",
    about: "हमारे बारे में",
    contact: "संपर्क",
    privacy: "गोपनीयता",
    terms: "नियम",
    cart: "कार्ट",
    myCart: "मेरा कार्ट",
    orders: "ऑर्डर",
    myOrders: "मेरे ऑर्डर",
    profile: "प्रोफ़ाइल",
    stock: "स्टॉक",
    wishlist: "पसंदीदा",
    bulkBuying: "थोक खरीद",
    settings: "सेटिंग्स",
    login: "लॉग इन",
    signIn: "साइन इन",
    register: "रजिस्टर",
    logout: "लॉग आउट",
    dashboard: "डैशबोर्ड",
    sellOnFarmConnect: "फार्मकनेक्ट पर बेचें",
    overview: "अवलोकन",
    farmerVerification: "किसान सत्यापन",
    allUsers: "सभी उपयोगकर्ता",
    farmersDirectory: "किसान निर्देशिका",
    buyersDirectory: "खरीदार निर्देशिका",
    produceModeration: "उत्पाद समीक्षा",
    allOrders: "सभी ऑर्डर",
    reportsDisputes: "रिपोर्ट और विवाद",
    systemSettings: "सिस्टम सेटिंग्स",
    myProducts: "मेरे उत्पाद",
    stockManagement: "स्टॉक प्रबंधन",
    addProduct: "उत्पाद जोड़ें",
    bulkRequests: "थोक अनुरोध",
    analytics: "विश्लेषण",
    farmProfile: "खेत प्रोफ़ाइल",
    harvest: "फसल",
    listShort: "+ जोड़ें",
    payouts: "भुगतान",
    requirements: "आवश्यकताएं",
    newRequirement: "नया अनुरोध",
    findFarmersMatches: "किसान खोजें",
    bulkOrders: "थोक ऑर्डर",
    companyProfile: "कंपनी प्रोफ़ाइल",
    matches: "मैच",
    verifyShort: "सत्यापित करें",
    usersShort: "उपयोगकर्ता",
    productsShort: "उत्पाद",
    buyerMenu: "खरीदार मेनू",
    farmerMenu: "किसान मेनू",
    bulkBuyerMenu: "थोक खरीदार मेनू",
    adminMenu: "प्रशासक मेनू",
    postLabel: "पोस्ट",

    footerPlatform: "प्लेटफ़ॉर्म",
    footerCompany: "कंपनी",
    footerSupport: "सहायता",
    footerForFarmers: "किसानों के लिए",
    footerForBuyers: "खरीदारों के लिए",
    footerAboutUs: "हमारे बारे में",
    footerContactUs: "संपर्क करें",
    footerContactSupport: "सहायता से संपर्क करें",
    footerPlatformGuide: "प्लेटफ़ॉर्म गाइड",
    footerCommunity: "समुदाय",
    footerPrivacyPolicy: "गोपनीयता नीति",
    footerTermsOfService: "सेवा की शर्तें",
    footerDescription:
      "कर्नाटक भर में स्थानीय किसान परिवारों को सीधे उपभोक्ताओं और व्यवसायों से जोड़ना। शून्य बिचौलिया शुल्क।",
    footerTaglineBottom: "कर्नाटक भर के सत्यापित स्थानीय किसानों का समर्थन",
    footerRightsReserved: "सर्वाधिकार सुरक्षित।",
    footerMobileTagline: "सीधे स्थानीय खेतों से",

    morningHarvestBadge: "सुबह की फसल • भोर में तोड़ी गई",
    heroTitle: "सीधे स्थानीय खेतों से ताज़ा उपज",
    heroSubtitlePrefix: "भोर में स्थानीय किसानों द्वारा तोड़ी गई ताज़ा उपज,",
    heroSubtitleSuffix: "कुछ ही घंटों में आपके दरवाज़े पर। 100% सीधा, शून्य कमीशन।",
    exploreHarvest: "फसल देखें",
    freshProduceNearYou: "आपके पास ताज़ा उपज",
    seeAll: "सभी देखें",
    allLabel: "सभी",
    noProduceMatchesFilter: "आपके फ़िल्टर से कोई उपज मेल नहीं खाती।",
    tryClearingSearch: "अपनी खोज साफ़ करें या सभी श्रेणियाँ देखें।",
    showAllProduce: "सभी उपज दिखाएं",
    notificationsTitle: "सूचनाएं",
    noNotifications: "कोई नई सूचना नहीं है।",
    markAllRead: "सभी को पढ़ा हुआ चिह्नित करें",

    searchPlaceholder: "ताज़ा सब्ज़ियाँ, फल, अनाज खोजें...",
    searchFarmsPlaceholder: "किसान या खेत का नाम खोजें...",
    categories: "श्रेणियाँ",
    browseCategories: "श्रेणियाँ देखें",
    allCategories: "सभी श्रेणियाँ",
    vegetables: "सब्ज़ियाँ",
    fruits: "फल",
    grains: "अनाज और दालें",
    grainsShort: "अनाज",
    pulses: "दालें",
    leafy: "हरी पत्तेदार",
    roots: "जड़ और कंद",
    dairy: "डेयरी और अंडे",
    dairyShort: "डेयरी",
    herbs: "जड़ी-बूटियाँ और मसाले",
    spices: "मसाले",
    valueAdded: "मूल्यवर्धित उत्पाद",
    valueAddedShort: "मूल्यवर्धित",
    valueAddedSectionTitle: "मूल्यवर्धित कृषि उत्पाद",
    valueAddedSectionSubtitle:
      "स्थानीय खेतों में छोटे बैच में तैयार शुद्ध शहद, गुड़, घी और अचार",
    farmCraftedBadge: "फार्म-निर्मित",
    smallBatchLabel: "छोटा बैच",
    batchDateLabel: "बैच / पैकिंग तिथि",
    honey: "शहद",
    jaggery: "गुड़",
    ghee: "घी",
    pickles: "अचार",
    noValueAddedMatches: "इस फ़िल्टर से कोई मूल्यवर्धित उत्पाद नहीं मिला।",
    other: "अन्य उत्पाद",
    sortNearest: "निकटतम",
    sortPriceAsc: "कम कीमत पहले",
    sortPriceDesc: "अधिक कीमत पहले",
    sortNewest: "ताज़ा कटी फसल",
    clearFilters: "फ़िल्टर हटाएं",
    filterByRadius: "दूरी दायरा",
    maxPriceFilter: "अधिकतम मूल्य फ़िल्टर",
    underPrice: "₹ से कम",
    freshProductsCount: "ताज़ा उत्पाद",
    fullFarmDirectory: "पूरी किसान निर्देशिका",
    openFullFarmerMap: "पूरा किसान मानचित्र खोलें",
    noProduceFound: "कोई उत्पाद नहीं मिला",
    noProduceFoundDesc: "फ़िल्टर हटाएं या किसी अन्य फसल को खोजें।",
    gridView: "ग्रिड दृश्य",

    localFarmers: "स्थानीय किसान",
    verifiedFarmersSubtitle: "आपके क्षेत्र में जिम्मेदारी से खेती करने वाले सत्यापित किसान",
    nearbyFarmers: "निकटवर्ती किसान",
    nearbyLocalFarms: "नज़दीकी स्थानीय खेत",
    verifiedSmallholderSubtitle: "आपके क्षेत्र के सत्यापित किसान",
    allFarms: "सभी खेत",
    viewAll: "सभी देखें",
    viewProfile: "प्रोफ़ाइल देखें",
    visitFarm: "खेत देखें",
    viewFarm: "खेत देखें",
    listView: "सूची दृश्य",
    mapView: "नक्शा दृश्य",
    exploreMap: "नक्शा देखें",
    locateMe: "मेरा स्थान",
    locating: "स्थान खोजा जा रहा है...",
    radiusKm: "दायरा",
    farmsFound: "किसान आपके क्षेत्र में उपलब्ध हैं",
    verifiedBadge: "सत्यापित खेत",
    verifiedShort: "सत्यापित",
    farmingPractices: "खेती के तरीके",
    freshToday: "आज का ताज़ा",
    harvestedLast24h: "पिछले 24 घंटों में कटी फसल",
    harvestedToday: "आज की ताज़ा कटाई",
    popularCategories: "लोकप्रिय श्रेणियाँ",
    exploreAll: "सभी देखें",
    showAllFreshToday: "आज की सभी ताज़ा उपज दिखाएं",
    nearbyFarmClusters: "नज़दीकी कृषि क्षेत्र",

    goodMorning: "सुप्रभात",
    goodAfternoon: "नमस्कार",
    goodEvening: "शुभ संध्या",
    friend: "मित्र",
    activeOrderInProgress: "सक्रिय ऑर्डर प्रगति पर है",
    activeOrderLabel: "सक्रिय ऑर्डर",
    statusLabel: "स्थिति",
    localFarm: "स्थानीय खेत",
    away: "दूर",
    produceItemsSingular: "उत्पाद",
    produceItemsPlural: "उत्पाद",
    bulkCalloutBadge: "व्यावसायिक थोक खरीद",
    bulkCalloutTitle: "रेस्तरां, हॉस्टल या सुपरमार्केट के लिए खरीद रहे हैं?",
    bulkCalloutDesc:
      "थोक आवश्यकताएं (100 kg+) पोस्ट करें और सीधे सत्यापित किसानों से जुड़ें।",
    postBulkRequest: "थोक अनुरोध पोस्ट करें",

    addToCart: "कार्ट में जोड़ें",
    addShort: "जोड़ें",
    addedToCart: "जोड़ा गया",
    pricePerUnit: "प्रति",
    inStock: "उपलब्ध",
    limitedStock: "सीमित स्टॉक",
    outOfStock: "स्टॉक समाप्त",
    outShort: "समाप्त",
    freshProduceLabel: "ताज़ा उपज",
    harvestDate: "फसल कटाई",
    directFromFarm: "सीधे खेत से",
    checkout: "चेकआउट",
    orderTotal: "कुल राशि",
    pickup: "सीधे खेत से पिकअप",
    localDelivery: "स्थानीय डिलीवरी",
    placeOrder: "ऑर्डर दें",
    cartEmptyTitle: "आपका कार्ट खाली है",
    cartEmptyDesc: "पास के स्थानीय खेतों से सुबह की ताज़ा फसल जोड़ें:",
    freeDeliveryUnlocked: "मुफ़्त सुबह की डिलीवरी अनलॉक",
    freeDeliveryThresholdPrefix: "से अधिक के ऑर्डर पर मुफ़्त:",
    addMorePrefix: "जोड़ें",
    unlockFreeDeliverySuffix: "और मुफ़्त सुबह की डिलीवरी पाएं",
    billSummary: "बिल विवरण",
    itemTotal: "कुल उत्पाद मूल्य",
    expressDawnDelivery: "एक्सप्रेस सुबह डिलीवरी",
    freeLabel: "मुफ़्त",
    toPay: "देय राशि",
    proceedToCheckout: "चेकआउट पर जाएं",

    editProfile: "प्रोफ़ाइल संपादित करें",
    savedLabel: "बचत",
    localFarmsLabel: "स्थानीय खेत",
    accountPreferences: "खाता और प्राथमिकताएं",
    savedDeliveryAddress: "सहेजा गया डिलीवरी पता",
    primaryLabel: "मुख्य",
    languageLabel: "भाषा",
    notificationsLabel: "सूचनाएं",
    pushSmsEnabled: "पुश और SMS सक्रिय",
    orderAlertsPaused: "ऑर्डर अलर्ट रुके हुए हैं",
    helpSupport: "सहायता और समर्थन",
    faqCustomerCare: "सवाल-जवाब और ग्राहक सेवा",
    notSignedIn: "साइन इन नहीं है",
    accountMember: "खाता सदस्य",
    verifiedBuyer: "सत्यापित खरीदार",
    verifiedBulkBuyer: "सत्यापित थोक खरीदार",
    verifiedFarmer: "सत्यापित किसान",

    allTab: "सभी",
    activeTab: "सक्रिय",
    completedTab: "पूर्ण",
    cancelledTab: "रद्द",
    noOrdersYet: "अभी तक कोई ऑर्डर नहीं",
    ordersAppearHere: "ऑर्डर देने के बाद वे यहाँ दिखाई देंगे।",
    myWishlist: "मेरी पसंदीदा सूची",
    savedForLater: "बाद के लिए सहेजा गया",
    clearAll: "सभी हटाएं",
    nothingSavedYet: "अभी कुछ भी सहेजा नहीं गया",
    saveFavouriteProduce: "जल्दी ऑर्डर करने के लिए अपने पसंदीदा उत्पाद सहेजें।",
    browseProduce: "उत्पाद देखें",
    clearWishlistTitle: "पसंदीदा सूची साफ़ करें?",
    cancelLabel: "रद्द करें",
    itemLabel: "उत्पाद",
    itemsLabel: "उत्पाद",

    farmUpdates: "खेत अपडेट",
    morningHarvestWindowOpen: "सुबह की फसल विंडो खुली है",
    pendingPickups: "लंबित पिकअप",
    weeklyEarnings: "साप्ताहिक कमाई",
    thisWeekGrowth: "+18% इस सप्ताह",
    activeLabel: "सक्रिय",
    harvestsLabel: "फसलें",
    ratingLabel: "रेटिंग",
    directEarningsValue: "100% सीधी",
    earningsLabel: "कमाई",
    addNewHarvest: "नई फसल जोड़ें",
    activeHarvestListings: "सक्रिय फसल सूची",
    manageAll: "सभी प्रबंधित करें",
    noHarvestsListedYet: "अभी तक कोई फसल सूचीबद्ध नहीं है",
    publishTodaysHarvest: "आज की सुबह की फसल प्रकाशित करें ताकि पास के खरीदार सीधे ऑर्डर कर सकें।",
    addHarvest: "फसल जोड़ें",
    leftLabel: "शेष",
    pickedMorning: "सुबह 6:00 बजे तोड़ी गई",

    statusRequested: "अनुमोदन प्रतीक्षित",
    statusAccepted: "ऑर्डर पक्का हुआ",
    statusPreparing: "फसल पैक हो रही है",
    statusReady: "पिकअप / डिलीवरी के लिए तैयार",
    statusCompleted: "डिलीवर किया गया",
    statusRejected: "अस्वीकृत",
    statusCancelled: "रद्द",

    roleFarmer: "किसान",
    roleBuyer: "उपभोक्ता",
    roleBulkBuyer: "थोक खरीदार",
    roleAdmin: "प्रशासक",
  },
};
