// A tab can reload or navigate away between sending a purchase and seeing its receipt.
const prefix = (userId: string) => "foyer.purchase." + userId + ".";
export const purchaseReviewKey = (userId: string, eventId: string) =>
  prefix(userId) + eventId;
export const pendingPurchaseKeys = (userId: string) =>
  Object.keys(sessionStorage).filter((key) => key.startsWith(prefix(userId)));
