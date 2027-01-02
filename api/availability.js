import { getBusy, getSettings } from './_lib/bookings.js';
import { route } from './_lib/http.js';

export default route({
  GET: async (_body, res) => {
    const [settings, busy] = await Promise.all([getSettings(), getBusy()]);
    // Short CDN cache keeps database reads low; the slot is re-checked when booking.
    res.setHeader('Cache-Control', 'public, s-maxage=20');
    return { settings, busy };
  },
});
