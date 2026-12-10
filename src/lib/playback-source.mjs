// Keep existing saved server IDs intact. Each provider owns a fixed range so
// continue-watching links never depend on the other provider's server count.
export const NGUONC_SERVER_OFFSET = 1000;
export function playbackSelection(value) {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 0;
  const nguonc = Number.isSafeInteger(id) && id >= NGUONC_SERVER_OFFSET && id < NGUONC_SERVER_OFFSET * 2;
  return { nguonc, offset: nguonc ? NGUONC_SERVER_OFFSET : 0, index: nguonc ? id - NGUONC_SERVER_OFFSET : id < NGUONC_SERVER_OFFSET ? id : 0 };
}
