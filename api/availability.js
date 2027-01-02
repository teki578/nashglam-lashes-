import { getBusy, getSettings, getTheme } from './_lib/bookings.js';
import { route } from './_lib/http.js';

export default route({
  GET: async (_body, res) => {
    const [settings, busy, theme] = await Promise.all([getSettings(), getBusy(), getTheme()]);
    // Short CDN cache keeps database reads low; the slot is re-checked when booking.
    res.setHeader('Cache-Control', 'public, s-maxage=20');
    return { settings, busy, theme };
  },
});
