import { SERVICES } from '../shared/catalog.js';
import { db } from './_lib/clients.js';
import { ApiError, route, text } from './_lib/http.js';

const TOPICS = [...SERVICES.map((s) => s.name), 'Lash Cleaning Package'];

export default route({
  GET: async (_body, res) => {
    const snap = await db().collection('reviews').where('status', '==', 'approved').get();
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return {
      reviews: snap.docs
        .map((d) => {
          const { name, rating, text: body, service, createdAt } = d.data();
          return { id: d.id, name, rating, text: body, service, createdAt };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 100),
    };
  },
  // New reviews wait for approval in the admin dashboard before they are shown.
  POST: async (body) => {
    if (body.website) return { ok: true }; // hidden field: only bots fill it in
    const review = {
      name: text(body.name, 60),
      text: text(body.text, 1000),
      rating: Number(body.rating),
      service: body.service,
    };
    if (!review.name || review.text.length < 10 || !TOPICS.includes(review.service)
      || !Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) {
      throw new ApiError(400, 'invalid_review');
    }
    await db().collection('reviews').add({ ...review, status: 'pending', createdAt: new Date().toISOString() });
    return { ok: true };
  },
});
